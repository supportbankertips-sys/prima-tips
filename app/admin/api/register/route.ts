import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
const schema=z.object({name:z.string().min(2),email:z.string().email().optional().or(z.literal("")),phone:z.string().min(7).optional().or(z.literal("")),country:z.string().min(2),password:z.string().min(10)});
export async function POST(req:Request){try{const v=schema.parse(await req.json());if(!v.email&&!v.phone)return NextResponse.json({error:"Enter an email address or phone number."},{status:400});const user=await db.user.create({data:{name:v.name,email:v.email||null,phone:v.phone||null,country:v.country,passwordHash:await hashPassword(v.password)}});await createSession(user);return NextResponse.json({ok:true})}catch(e:any){return NextResponse.json({error:e?.code==="P2002"?"That email or phone number is already registered.":"Please check your details and try again."},{status:400})}}
