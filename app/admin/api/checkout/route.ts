import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { initiatePaylorkPayment } from "@/lib/paylork";
import { PLANS } from "@/lib/plans";
const schema=z.object({plan:z.enum(["DAILY","WEEKLY","MONTHLY"]),region:z.enum(["KENYA","GLOBAL"]),currency:z.string().length(3).default("KES")});
export async function POST(req:Request){
 const session=await currentUser(); if(!session)return NextResponse.json({error:"Please log in first."},{status:401});
 try{
  const input=schema.parse(await req.json()); const user=await db.user.findUniqueOrThrow({where:{id:session.id}});
  const plan=PLANS[input.plan]; const currency=input.region==="KENYA"?"KES":input.currency.toUpperCase();
  if(input.region==="KENYA"&&user.country!=="Kenya")return NextResponse.json({error:"Use Global Payments for non-Kenyan accounts."},{status:400});
  const subscription=await db.subscription.create({data:{userId:user.id,plan:input.plan,status:"PENDING"}});
  const reference=`PRIMA-${crypto.randomUUID()}`;
  const payment=await db.payment.create({data:{userId:user.id,subscriptionId:subscription.id,reference,provider:"PAYLOR",currency,amount:plan.amount,status:"PENDING"}});
  const result=await initiatePaylorkPayment(input.region,{reference,amount:plan.amount,currency,email:user.email||undefined,phone:user.phone||undefined,country:user.country,callbackUrl:`${process.env.APP_URL}/api/paylork/webhook`});
  await db.payment.update({where:{id:payment.id},data:{providerTransaction:result.transactionId||undefined,checkoutUrl:result.checkoutUrl||undefined,rawStatus:result.status}});
  return NextResponse.json({checkoutUrl:result.checkoutUrl,flow:result.flow,status:result.status,reference});
 }catch(e:any){return NextResponse.json({error:e.message||"Unable to start checkout."},{status:400})}
}
