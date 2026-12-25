import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
export async function POST(req:Request){const {identity,password}=await req.json();if(typeof identity!=="string"||typeof password!=="string")return NextResponse.json({error:"Enter your login details."},{status:400});const user=await db.user.findFirst({where:{OR:[{email:identity},{phone:identity}]}});if(!user||!(await verifyPassword(password,user.passwordHash)))return NextResponse.json({error:"Invalid email/phone or password."},{status:401});await createSession(user);return NextResponse.json({ok:true})}
