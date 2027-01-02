import { SITE_PLANS, SUPPORT_EMAIL, PRIVACY_EMAIL, TRIAL_DAYS } from "@/lib/site";

/** Answers on the public Help page. Button and page names are the ones on the app screens: change them here when a screen changes.
 *  The short articles of the help panel inside the app are separate (components/help/articles.ts, with Hindi). */
export interface Answer { q: string; a: string; steps?: string[]; after?: string }
export interface Topic { id: string; title: string; answers: Answer[] }

const [starter, pro] = SITE_PLANS;
const rs = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const HELP: Topic[] = [
  { id: "start", title: "Getting started", answers: [
    { q: "How do I start?", a: "You need a phone or computer with internet, an email address and your garage details.", steps: ["Tap Start free and enter your garage name, email and a password.", "Type the 6-digit code we send to your email.", "Fill in the setup: garage and owner, GST, timings, services and team.", "Open New job and take in your first car."] },
    { q: "Do I need to install an app or buy a computer?", a: "No. KEPLIX opens in the browser of any phone or computer. On an iPhone, tap Share and then Add to Home Screen to open it like an app. It needs internet to save your work." },
    { q: "Can I bring my old customers from Excel or a notebook?", a: "Yes, if the list is saved as a CSV file. Excel and Google Sheets can both save one. Only the owner can do this.", steps: ["Open Settings, then Data.", "Under Import your data, choose Customers + vehicles.", "Choose the CSV file and check the rows it shows.", "Add the customers. Duplicates and rows with mistakes are left out."] },
    { q: "How do I change the app to Hindi?", a: "Open Settings, then My account, and choose the language. It changes on that phone or computer only. Bills and the pages your customers open stay in English." },
  ] },
  { id: "sign-in", title: "Signing in and staff", answers: [
    { q: "I am the owner and I forgot my password", a: "On the owner log in page, tap the forgot password link and enter the email you signed up with. Open the email we send and choose a new password. If nothing comes, look in the spam folder." },
    { q: "A staff member forgot their PIN", a: "The owner can give them a new one. Managers can too, if their role allows it.", steps: ["Open Staff and find the person.", "Tap Reset PIN.", "Send them the new invite. They open it and choose a new 6-digit PIN."] },
    { q: "How do I add a mechanic, manager or accountant?", a: "Each person gets their own login.", steps: ["Open Staff and tap Invite someone.", "Enter their name and mobile number and choose a role.", "Send the invite link on WhatsApp and tell them the 6-digit code.", "They open the link, type the code and choose their own PIN."], after: "After that they sign in on the staff log in page with their mobile number and PIN." },
    { q: "What can each role see?", a: "The owner sees everything. A manager runs the counter: jobs, customers, bills and stock. A mechanic sees their own jobs, without prices or customer phone numbers. An accountant sees money, dues and reports. The owner can change this in Settings, under Roles and permissions." },
    { q: "Someone left my garage. How do I stop their login?", a: "Give their open jobs to someone else first. Then open Staff, find the person and choose Deactivate. They are signed out at once." },
  ] },
  { id: "jobs", title: "Job cards and estimates", answers: [
    { q: "How do I make a job card?", a: "A full job has four steps, from check-in to handover.", steps: ["Tap New job and type the number plate. If the car has come before, its customer is filled in.", "Write what the customer says is wrong. Add photos and marks if you want a record.", "Choose a mechanic.", "Tap Save and go to estimate."], after: "For small work like a puncture or a bulb, use Quick job. It is one screen and has no estimate step." },
    { q: "How does the customer approve an estimate?", a: "Add each job or part with its price, then tap Send estimate on WhatsApp. WhatsApp opens with the message ready and you press send. The customer opens the link and says yes from their phone. If they tell you on a call, tap Customer said yes on call." },
    { q: "The mechanic found more work. What do I do?", a: "Open the job and add it under Extra work, then send the new lines for approval. Only lines the customer has said yes to go on the bill." },
    { q: "How do I give the car back?", a: "Generate the bill, take the payment or mark it pay later, then go to handover and tap Create gate pass. The job closes after that." },
  ] },
  { id: "bills", title: "Bills and GST", answers: [
    { q: "How do I make a GST bill?", a: "First open Settings, then Garage profile, and set your GST type and GSTIN. After that every job bill shows the right tax. Open the job, go to the bill, take the payment and tap Generate bill." },
    { q: "I am not registered for GST. Can I still make bills?", a: "Yes. Choose Unregistered in Garage profile and your bills are plain receipts with no GST. If you are on the composition scheme, choose Composition and you get a bill of supply." },
    { q: "I made a mistake on a bill. Can I change it?", a: "A bill is a tax record, so it is locked once it is made. The owner can cancel it, which keeps it on file as cancelled and puts the parts back in stock. To take only some money off, make a credit note." },
    { q: "What do I give my CA?", a: "Open Reports, then Export for CA. Choose the month and download the Excel file, the GSTR-1 file or the file for Tally. Ask your CA to check the numbers before filing." },
  ] },
  { id: "money", title: "UPI, dues and daily hisab", answers: [
    { q: "How does a customer pay me by UPI?", a: "Add your UPI ID in Garage profile. Your bills then show a QR code that pays your own UPI ID. The money goes straight to your bank and KEPLIX takes no cut." },
    { q: "A customer sent a UTR. What do I do with it?", a: "The UTR is the 12-digit number of a UPI payment. Find it in your bank app and match the amount, then confirm the payment in KEPLIX. If you cannot find it, do not confirm it. Call the customer." },
    { q: "How do I remind a customer who owes me money?", a: "Open Dues and tap Remind next to the name. WhatsApp opens with a polite message and you press send. KEPLIX never sends a reminder by itself." },
    { q: "How do I close the day?", a: "Open Daily hisab, count the cash in the drawer, type the amount and close the day. If the cash is short or over, write why." },
  ] },
  { id: "stock", title: "Stock and suppliers", answers: [
    { q: "How do I add parts to stock?", a: "Open Purchases and make a new bill from the one your supplier gave you. Saving it puts the parts on your shelf. If you choose to pay later, the total is added to what you owe that supplier." },
    { q: "Why can I not open Stock?", a: `Stock comes with ${pro.name}. If your garage has that plan and you still cannot open it, your role does not include it. Ask the owner.` },
  ] },
  { id: "plan", title: "Your plan and payment", answers: [
    { q: "What does KEPLIX cost?", a: `The first ${TRIAL_DAYS} days are free with everything open. After that, ${starter.name} is ${rs(starter.rupees)} a month and ${pro.name} is ${rs(pro.rupees)} a month, plus 18% GST. ${starter.name} has 5 staff logins and ${pro.name} has no limit. The owner login is free.` },
    { q: "How do I pay for a plan?", a: "Only the owner can do this.", steps: ["Open Settings, then Plan and billing, and choose a plan.", "Pay on the Razorpay page that opens.", "Wait to be brought back to KEPLIX. Your plan starts as soon as the payment is received."], after: "If the page shows our UPI ID instead, pay it with any UPI app, type the 12-digit UTR and tap I have paid. No money is taken again by itself next month." },
    { q: "What happens when the free days end?", a: "Your records stay safe and open, and you can download them. You can finish the cars already in the garage. To add new work, choose a plan." },
    { q: "Can I get my money back?", a: `Yes, in full, if you ask within 7 days of paying. Open Settings, then Plan and billing, and tap Ask for a refund, or write to ${SUPPORT_EMAIL} with the payment number shown in Plan and billing. If you paid twice by mistake, we always refund the extra payment.` },
  ] },
  { id: "data", title: "Your data and privacy", answers: [
    { q: "How do I download all my data?", a: "The owner can open Settings, then Data. Under Export everything, each list has its own download button: customers, jobs, bills and dues. It is free, also after your plan ends." },
    { q: "A customer asks me to erase their details", a: "The owner can open Settings, then Data, find the customer and tap Erase details. Their name, phone and address are removed. Bills and jobs stay, because you need them for tax." },
    { q: "How do I close my account?", a: `The owner can ask for it in Settings, then Data, under Delete garage. Download your data first. You have 30 days to change your mind. After that the garage is deleted, except records the law says must be kept. For anything else about your details, write to ${PRIVACY_EMAIL}.` },
  ] },
];

/** "What do you need?" on the Help page: what to tell us, and a message the visitor can change before sending. */
export interface Need { id: string; label: string; title: string; tell: string[]; message: string; subject: string; note?: string; to?: "privacy" | "garage" }
export const NEEDS: Need[] = [
  { id: "buy", label: "I want to know about KEPLIX", title: "Ask us before you start", tell: ["Your garage name and city", "How many people work there", "What you use today: notebook, Excel or another app"], subject: "I want to know about KEPLIX", message: "Hi KEPLIX, I want to know more about it for my garage.\n\nGarage name and city: \nPeople in the garage: \nWhat we use today: " },
  { id: "broken", label: "Something is not working", title: "Tell us what went wrong", tell: ["What you were trying to do", "The words you saw on the screen, or a screenshot", "Your phone or computer, and the browser"], subject: "Something is not working", message: "Hi KEPLIX, something is not working.\n\nGarage name: \nWhat I was trying to do: \nWhat the screen says: \nPhone or computer: " },
  { id: "signin", label: "I cannot sign in", title: "Get back into your account", tell: ["Garage name", "Whether you are the owner or staff", "What the screen says when you try"], subject: "I cannot sign in", message: "Hi KEPLIX, I cannot sign in.\n\nGarage name: \nI am the (owner / staff): \nWhat the screen says: ", note: "Staff: ask your garage owner first. They can give you a new PIN at once." },
  { id: "plan", label: "Plan, payment or refund", title: "Sort out a payment to KEPLIX", tell: ["Garage name", "The amount and the date you paid", "The payment number from Plan and billing, or the UTR from your UPI app"], subject: "Plan, payment or refund", message: "Hi KEPLIX, I need help with my plan payment.\n\nGarage name: \nAmount and date: \nPayment number or UTR: \nWhat I need: ", note: "For a refund, write within 7 days of paying." },
  { id: "privacy", label: "My data and privacy", title: "Ask about your details", tell: ["Whether you want to see, correct or erase your details", "The garage name, if a garage has your details"], subject: "My data and privacy", message: "Hi KEPLIX, I have a request about my details.\n\nI want to (see / correct / erase): \nGarage name, if any: ", note: "We reply within 7 days and finish within 30 days.", to: "privacy" },
  { id: "customer", label: "My car is at a garage", title: "Call the garage, not us", tell: ["When your car will be ready", "A price, an estimate or a bill", "A payment you made to the garage"], subject: "", message: "", note: "The garage's phone number is on your bill, and the page they sent you has a Call garage button. KEPLIX only makes the app. We cannot see your car or change a bill.", to: "garage" },
];
