import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPaylorkWebhook } from "@/lib/paylork";
import { subscriptionExpiry } from "@/lib/subscriptions";
export async function POST(req:Request){
 const raw=await req.text();
 const globalSig=req.headers.get("x-paylor-signature");
 const localSig=req.headers.get("x-webhook-signature");
 const signature=globalSig||localSig;
 if(!verifyPaylorkWebhook(raw,signature))return NextResponse.json({error:"Invalid webhook signature"},{status:401});
 const event=JSON.parse(raw);
 const global=!!globalSig;
 const reference=String(global?(event.merchantReference||event.reference):(event.transaction?.reference||""));
 const eventName=String(event.event||"");
 const status=global?String(event.status||"").toUpperCase():(eventName==="payment.success"?"COMPLETED":eventName==="payment.failed"?"FAILED":String(event.transaction?.status||"").toUpperCase());
 if(!reference)return NextResponse.json({error:"Missing merchant reference"},{status:400});
 try{
  await db.$transaction(async tx=>{
   const payment=await tx.payment.findUnique({where:{reference},include:{subscription:true}});
   if(!payment||!payment.subscription)return;
   const eventKey=String(event.id||`${eventName}:${reference}:${status}`);
   try{await tx.webhookEvent.create({data:{eventKey,provider:"PAYLOR"}})}catch(e:any){if(e?.code==="P2002")return;throw e}
   if((global&&["CONFIRMED","SETTLED"].includes(status))||(!global&&status==="COMPLETED")){
    const now=new Date();
    await tx.payment.update({where:{id:payment.id},data:{status:"PAID",providerTransaction:String(event.transaction?.id||event.transactionId||""),rawStatus:status}});
    await tx.subscription.update({where:{id:payment.subscriptionId!},data:{status:"ACTIVE",startsAt:now,expiresAt:subscriptionExpiry(payment.subscription.plan,now)}});
   }else if(["FAILED","CANCELLED"].includes(status)){
    await tx.payment.update({where:{id:payment.id},data:{status:status==="FAILED"?"FAILED":"CANCELLED",rawStatus:status}});
    await tx.subscription.update({where:{id:payment.subscriptionId!},data:{status:"CANCELLED"}});
   }
  });
  return NextResponse.json({received:true});
 }catch{return NextResponse.json({error:"Webhook processing failed"},{status:500})}
}
