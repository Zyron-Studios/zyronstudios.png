import { site } from "@/config/site";

export interface LegalDoc { slug: string; title: string; summary: string; sections: { h: string; p: string[] }[] }

/** Placeholders stay visible until real details are supplied through environment variables. Nothing here is invented. */
const entity = site.contact.legalEntity ?? "[LEGAL ENTITY NAME TO BE SUPPLIED]";
const email = site.contact.email ?? "[CONTACT EMAIL TO BE SUPPLIED]";
const address = site.contact.address ?? "[BUSINESS ADDRESS TO BE SUPPLIED]";
const officer = site.contact.informationOfficer ?? "[INFORMATION OFFICER DETAILS TO BE SUPPLIED]";

export const DRAFT_NOTICE =
  "DRAFT for legal review. This document has not been reviewed by a qualified South African legal professional and must not be treated as final. Publishing this page does not mean MyRoomza is compliant with any law.";

export const legalDocs: LegalDoc[] = [
  {
    slug: "terms", title: "Terms and Conditions", summary: "The rules for using the MyRoomza website.",
    sections: [
      { h: "1. Who we are", p: [`MyRoomza (“we”, “us”) is an online platform that helps students discover student accommodation in South Africa. The responsible party is ${entity}, ${address}. Contact: ${email}.`] },
      { h: "2. What MyRoomza is, and is not", p: ["MyRoomza is a listing and discovery platform. Accommodation is offered by independent providers. We are not the landlord, agent or manager of any listed property, and we are not a party to any lease or arrangement between a student and a provider.", "We do not take payments, hold deposits or guarantee that a property exists, is available, is safe, or matches its description. We have not verified providers unless a listing clearly says so, and at the moment no verification process is operated."] },
      { h: "3. Your account", p: ["You may browse without an account. You need an account to save residences, send some enquiries and to list accommodation. Keep your password secret and provide accurate details. You are responsible for activity on your account.", "You must be at least 18, or have the consent of a parent or guardian, to enter a lease or pay for accommodation."] },
      { h: "4. Using the site", p: ["You agree to follow our Acceptable Use Policy. You will not misuse the site, scrape it at scale, attempt unauthorised access, post unlawful or misleading content, or use contact details of providers or students for unrelated marketing."] },
      { h: "5. Listings and provider responsibility", p: ["Providers are responsible for the accuracy and lawfulness of everything in their listings, including prices, availability, photos, facilities, rules and their right to advertise the property. See the Listing Rules and Provider Agreement."] },
      { h: "6. Your responsibility as a student", p: ["Verify the provider and property before paying. View the property in person or via a live video call, confirm the owner or agent, and obtain a written lease. Read our Safety and Scam Guidance."] },
      { h: "7. Limits of liability", p: ["To the extent permitted by law, MyRoomza is not liable for losses arising from dealings between students and providers, or from inaccurate listings we did not create. Nothing in these terms limits any right you have under the Consumer Protection Act 68 of 2008, the Protection of Personal Information Act 4 of 2013, or any other law that cannot be limited by agreement, and nothing excludes liability for our gross negligence or intentional misconduct."] },
      { h: "8. Content and intellectual property", p: ["The MyRoomza name, design and software belong to us or our licensors. Providers keep ownership of their content but give us a non-exclusive licence to display it on the platform for as long as it is listed."] },
      { h: "9. Suspension and removal", p: ["We may remove listings or suspend accounts that break these terms or the law, or that are reported as misleading or fraudulent. We will explain our reasons where reasonably possible."] },
      { h: "10. Electronic communications", p: ["You agree that notices may be given electronically, in line with the Electronic Communications and Transactions Act 25 of 2002. You can contact us at the address above."] },
      { h: "11. Changes and governing law", p: ["We may update these terms and will show the date of the latest version. These terms are governed by the laws of South Africa."] },
    ],
  },
  {
    slug: "privacy", title: "Privacy Policy", summary: "How MyRoomza collects, uses and protects personal information.",
    sections: [
      { h: "1. Responsible party", p: [`${entity}, ${address}. Email: ${email}. Information Officer: ${officer}.`] },
      { h: "2. Information we collect", p: ["Account details: name, email address, hashed password, role, optional phone and institution.", "Provider details: business name, contact person, phone, provider type and the content of listings, including photos and contact details you choose to publish.", "Enquiries and reports: the name, email, phone and message you submit.", "Technical data: a hashed form of your network address for rate limiting and fraud prevention, session cookies, and the cookie choice you make. We do not currently use analytics or advertising trackers."] },
      { h: "3. Why we use it", p: ["To run your account, show listings, pass your enquiry to a provider, review and moderate listings, prevent spam and fraud, answer complaints, and meet legal obligations. We use it only for these purposes and do not sell personal information."] },
      { h: "4. Who receives it", p: ["When you send an enquiry, your name, email, phone (if given) and message are sent to the provider of that listing. Our administrators can see account, enquiry and report data to run the platform. Service providers we use (hosting, email delivery, map tiles) process data on our behalf. Map tiles are loaded from the configured tile provider, which can see your device's network address."] },
      { h: "5. Retention", p: ["We keep account data while your account is active. Enquiries and reports are kept only as long as needed to handle them and for a limited period afterwards [RETENTION PERIODS TO BE CONFIRMED]. When you ask us to delete your account we remove your account, saved residences and, for providers, their listings, except where we must keep records by law."] },
      { h: "6. Security", p: ["Passwords are stored as salted hashes. Sessions use secure, HTTP-only cookies. Access to administrative functions is restricted and logged. No system is perfectly secure, and we will notify affected people and the Information Regulator where the law requires."] },
      { h: "7. Your rights", p: ["Under POPIA you may ask to access, correct or delete your personal information, object to processing, or withdraw consent. Use the deletion request on your account page or email us. You may also complain to the Information Regulator (South Africa)."] },
      { h: "8. Children", p: ["MyRoomza is intended for people aged 18 and over. If you are under 18, use it only with a parent or guardian."] },
      { h: "9. Changes", p: ["We will update this policy as the platform changes and show the date of the latest version."] },
    ],
  },
  {
    slug: "cookies", title: "Cookie Policy", summary: "Which cookies and similar technologies MyRoomza uses.",
    sections: [
      { h: "1. What we use today", p: ["Necessary: a session cookie (mr_session) that keeps you signed in, and a browser-storage entry that remembers your cookie choice. These are needed for the site to work and are not optional.", "Analytics: none are installed at present.", "Marketing: none are installed at present."] },
      { h: "2. Your choices", p: ["You can accept all, reject optional cookies, or manage preferences in the cookie notice, and change your choice at any time using “Cookie preferences” in the footer. If analytics or marketing tools are added later, they will not load until you have opted in."] },
      { h: "3. Third parties", p: ["Map images are requested from a map tile provider when you open a map. This is part of delivering the map and may expose your network address to that provider."] },
      { h: "4. Contact", p: [`Questions about cookies: ${email}.`] },
    ],
  },
  {
    slug: "popia", title: "POPIA Personal Information Notice", summary: "Your rights and our duties under the Protection of Personal Information Act.",
    sections: [
      { h: "1. Responsible party and Information Officer", p: [`Responsible party: ${entity}, ${address}.`, `Information Officer: ${officer}.`, `Contact: ${email}.`] },
      { h: "2. Purpose and lawful basis", p: ["We process personal information to provide the MyRoomza service: accounts, listings, enquiries, moderation, security and legal compliance. Our lawful bases are your consent (for example, sending an enquiry), performance of a request you make, our legitimate interests in running a safe platform, and legal obligation. Providing information is voluntary, but we may be unable to provide some features without it."] },
      { h: "3. Information and recipients", p: ["See the Privacy Policy for the categories of information and who receives it. An enquiry is shared with the relevant provider. We do not transfer personal information outside South Africa except where our hosting, email or map providers process data abroad; we will use providers who give adequate protection [HOSTING LOCATION TO BE CONFIRMED]."] },
      { h: "4. Your rights", p: ["You may request confirmation that we hold your information, access to it, correction or deletion, and may object to processing or withdraw consent. Make a request through your account page or by emailing us. We will respond within a reasonable time and may need to verify your identity."] },
      { h: "5. Complaints", p: ["If you are unhappy with how we handle your information, contact us first. You may also lodge a complaint with the Information Regulator (South Africa) at inforegulator.org.za."] },
    ],
  },
  {
    slug: "disclaimer", title: "Disclaimer", summary: "Limits of what MyRoomza can promise.",
    sections: [
      { h: "1. Information is supplied by providers", p: ["Prices, availability, facilities, photos, security and accessibility details and rules are supplied by providers. MyRoomza does not guarantee they are accurate, complete or current."] },
      { h: "2. No verification claims", p: ["Unless a listing explicitly states that it has passed a specific MyRoomza verification process, MyRoomza has not verified the provider, the property, ownership, safety or legal compliance. No such process exists at the time of writing."] },
      { h: "3. Distances and maps", p: ["Distances shown are straight-line estimates and are not walking or driving times. Map positions may be approximate. Directions links open third-party map services."] },
      { h: "4. Demo content", p: ["Listings labelled “Demo” are fictional examples for development and are not real accommodation."] },
      { h: "5. Your rights are unaffected", p: ["This disclaimer does not remove any right you have under South African law, including the Consumer Protection Act."] },
    ],
  },
  {
    slug: "listing-rules", title: "Listing Content Rules", summary: "What providers may and may not publish.",
    sections: [
      { h: "1. Accuracy", p: ["Describe the property truthfully. State the real monthly price, what it includes, deposit and other costs. Do not advertise rooms that are not available."] },
      { h: "2. Photos", p: ["Use only photos of the actual property that you own or have permission to use. Do not use stock images, images of other properties or heavily edited images that misrepresent the space."] },
      { h: "3. Location", p: ["Place the map pin accurately. You may choose to show only an approximate area to protect residents' privacy."] },
      { h: "4. Lawful and fair advertising", p: ["Listings must comply with South African law, including the Consumer Protection Act and the Rental Housing Act. Do not publish content that unfairly discriminates, is offensive, or promises things you cannot deliver."] },
      { h: "5. Contact details", p: ["Provide working contact details in the contact fields. Do not place phone numbers, emails or payment instructions in descriptions."] },
      { h: "6. Prohibited", p: ["Requests for payment before a viewing, fake or duplicate listings, misleading urgency, and listings for properties you have no right to rent out are prohibited and will be removed."] },
      { h: "7. Review and removal", p: ["Listings are reviewed before publication. We may reject, pause or remove listings that break these rules or are reported as misleading."] },
    ],
  },
  {
    slug: "provider-agreement", title: "Provider / Listing Agreement", summary: "The agreement between MyRoomza and accommodation providers.",
    sections: [
      { h: "1. Parties and scope", p: [`This agreement is between ${entity} (“MyRoomza”) and the provider who creates a listing. MyRoomza provides a platform to advertise accommodation. MyRoomza is not a party to any rental agreement.`] },
      { h: "2. Provider warranties", p: ["You confirm that you are entitled to advertise the property, that your information is accurate and current, that you will keep availability up to date, that your photos are your own or properly licensed, and that you will comply with all applicable laws."] },
      { h: "3. Review and publication", p: ["Listings are reviewed before going live and edits to live listings may be reviewed again. Listings are published for a limited period and must be renewed. We may reject or remove listings at our discretion in line with the Listing Rules."] },
      { h: "4. Enquiries and personal information", p: ["You will receive students' contact details in enquiries. You must use them only to respond to that enquiry, handle them in line with POPIA, and not add students to marketing lists without their consent."] },
      { h: "5. Fees", p: ["At the time of writing no fees are charged. If fees are introduced you will be told in advance and this agreement will be updated. [COMMERCIAL TERMS TO BE CONFIRMED]"] },
      { h: "6. Liability and indemnity", p: ["You are responsible for your listings and dealings with students. To the extent the law allows, you will compensate MyRoomza for losses caused by your breach of this agreement or by unlawful or misleading content. Nothing here limits statutory rights that cannot lawfully be limited."] },
      { h: "7. Termination", p: ["You may remove your listings at any time. We may suspend or end your access for breaches, with reasons given where reasonably possible."] },
    ],
  },
  {
    slug: "acceptable-use", title: "Acceptable Use Policy", summary: "Behaviour that is not allowed on MyRoomza.",
    sections: [
      { h: "1. You must not", p: ["Post false, fraudulent or misleading information; impersonate another person or business; harass, threaten or discriminate against others; upload malware; scrape or overload the platform; try to access accounts or data you are not authorised to see; or use the platform for unsolicited marketing."] },
      { h: "2. Contacting people", p: ["Use contact details only for the enquiry or listing they relate to."] },
      { h: "3. Enforcement", p: ["We may remove content, restrict features or suspend accounts, and may report unlawful activity to the authorities."] },
    ],
  },
  {
    slug: "complaints", title: "Reporting and Complaints Procedure", summary: "How to report a listing or make a complaint, and what happens next.",
    sections: [
      { h: "1. Report a listing", p: ["Use the “Report” button on a listing or the report form. Describe what is wrong. You may leave your email if you are happy for us to follow up."] },
      { h: "2. Make a general complaint", p: [`Use the contact form or email ${email}. Please include relevant links and dates.`] },
      { h: "3. What we do", p: ["An administrator reviews each report and may pause or remove a listing, contact the provider, or suspend an account. Every administrative action is recorded in an audit log. We aim to acknowledge reports promptly [TARGET RESPONSE TIME TO BE CONFIRMED]."] },
      { h: "4. Escalation", p: ["If you are not satisfied, you may approach the relevant ombud or regulator, including the National Consumer Commission or the Information Regulator for privacy matters, or seek legal advice."] },
      { h: "5. Emergencies and crime", p: ["If you are in danger call the SAPS on 10111 (or 112 from a mobile). Report fraud to the police and your bank immediately."] },
    ],
  },
  {
    slug: "safety", title: "Safety and Scam Awareness", summary: "How to avoid accommodation scams and stay safe.",
    sections: [
      { h: "Before you pay anything", p: ["Never pay a deposit or rent for a place you have not seen. View it in person, or on a live video call that shows the actual property and the person who says they own or manage it.", "Ask for proof that the person is the owner or an authorised agent, and check the street address, title or agency details independently.", "Be suspicious of prices far below similar listings, urgency (“other students are about to pay”), and requests to pay by e-wallet, cash deposit, gift cards or crypto."] },
      { h: "Red flags", p: ["The provider will not meet or video call. The photos look like a different property or appear in other listings. The contact is only on WhatsApp and avoids giving an address. You are asked to sign nothing, or to pay before receiving a lease."] },
      { h: "Protect yourself", p: ["Get a written lease. Pay by traceable bank transfer to an account in the name of the owner or registered agency, and keep proof. Do not share ID documents or banking details until you have confirmed the provider is genuine.", "Tell a friend or family member where you are going to a viewing."] },
      { h: "MyRoomza's role", p: ["MyRoomza does not handle payments and does not currently verify providers. Listings are reviewed for completeness and obvious problems, which is not a guarantee. If something looks wrong, use the Report button on the listing."] },
      { h: "If you think you've been scammed", p: ["Contact your bank immediately, open a case at your nearest police station, and report the listing to us so it can be removed."] },
    ],
  },
];

export const getLegalDoc = (slug: string) => legalDocs.find((d) => d.slug === slug);
