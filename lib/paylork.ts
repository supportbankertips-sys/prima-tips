import crypto from "node:crypto";
const API_ROOT = "https://api.paylorke.com/api/v1";
type PaymentInput = { reference:string; amount:number; currency:string; email?:string; phone?:string; callbackUrl:string; country:string; rail?:string };
async function api<T>(base:string,key:string,path:string,init:RequestInit={}):Promise<T>{
  const response=await fetch(`${base.replace(/\/$/,"")}${path}`,{...init,headers:{"Authorization":`Bearer ${key}`,"Content-Type":"application/json",...(init.headers||{})},cache:"no-store"});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data?.error?.message||data?.message||`Paylork request failed (${response.status})`);
  return data as T;
}
export async function initiatePaylorkPayment(region:"KENYA"|"GLOBAL",input:PaymentInput){
  if(region==="KENYA"){
    const key=process.env.PAYLORK_KENYA_API_KEY;
    if(!key) throw new Error("Kenya Paylork API key is not configured.");
    if(!input.phone) throw new Error("Add a mobile number to receive the M-Pesa STK prompt.");
    const base=(process.env.PAYLORK_KENYA_BASE_URL||API_ROOT).replace(/\/$/,"");
    const result=await api<{transactionId:string;status:string}>(base,key,"/merchants/payments/stk-push",{method:"POST",headers:{"Idempotency-Key":input.reference},body:JSON.stringify({phone:input.phone.replace(/\D/g,""),amount:input.amount,reference:input.reference,description:"Prima Tips VIP subscription",callbackUrl:input.callbackUrl})});
    return {checkoutUrl:null,transactionId:result.transactionId,status:result.status,flow:"PUSH" as const};
  }
  const key=process.env.PAYLORK_GLOBAL_API_KEY;
  if(!key) throw new Error("Global Paylork API key is not configured.");
  const base=(process.env.PAYLORK_GLOBAL_BASE_URL||API_ROOT).replace(/\/$/,"");
  const providers=await api<{success:boolean;providers:Array<{rail:string;country:string;currencies:string[];collectionFlow:"PUSH"|"REDIRECT";live:boolean;capabilities:{collect:boolean};minAmount:number;maxAmount:number}>}>(base,key,"/global/providers");
  const countryCode=({Tanzania:"TZ",Uganda:"UG",Nigeria:"NG",Ghana:"GH","South Africa":"ZA","United Kingdom":"GB","United States":"US"} as Record<string,string>)[input.country]||"KE";
  const provider=providers.providers.find(p=>p.live&&p.capabilities?.collect&&p.country===countryCode&&p.currencies.includes(input.currency.toUpperCase())&&(!input.rail||p.rail===input.rail));
  if(!provider) throw new Error(`No live Paylork collection provider is enabled for ${input.country} / ${input.currency}.`);
  if(input.amount<provider.minAmount||input.amount>provider.maxAmount) throw new Error(`Payment amount is outside this provider's supported range (${provider.minAmount}–${provider.maxAmount}).`);
  const body:any={rail:provider.rail,amount:input.amount,currency:input.currency.toUpperCase(),description:"Prima Tips VIP subscription"};
  if(provider.collectionFlow==="PUSH"){
    if(!input.phone) throw new Error("This payment provider requires a phone number.");
    body.msisdn=input.phone;
  }else{
    if(!input.email) throw new Error("This payment provider requires an email address.");
    body.customerEmail=input.email;
    body.callbackReturnUrl=input.callbackUrl;
  }
  const result=await api<any>(base,key,"/global/collections",{method:"POST",headers:{"Idempotency-Key":input.reference},body:JSON.stringify(body)});
  return {checkoutUrl:result.authorizationUrl||null,transactionId:result.collection?.reference||null,status:result.collection?.status||"PENDING",flow:provider.collectionFlow};
}
export function verifyPaylorkWebhook(rawBody:string,signature:string|null,secret=process.env.PAYLORK_WEBHOOK_SECRET){
  if(!signature||!secret)return false;
  const expected=crypto.createHmac("sha256",secret).update(rawBody).digest("hex");
  const a=Buffer.from(signature,"hex"),b=Buffer.from(expected,"hex");
  return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
