/** Canned answers for the demo chat. Pure code, so the instant demo (client) and the saved demo (server) behave identically. */
const DEMO_TAG = "(Automated demo reply. This is not a real host.)";
const DEMO_RULES: [RegExp, string][] = [
  [/\b(price|cost|rent|how much|r\d{3,})/i, "Rooms start from the price on the listing. Water and Wi-Fi are included, electricity is prepaid. Happy to send a full breakdown."],
  [/\b(deposit)/i, "The deposit is usually one month's rent, refundable at the end of the lease after a room check."],
  [/\b(view|viewing|visit|see the (room|place))/i, "You are welcome to view the place. Weekdays after 15:00 or Saturday morning work well. What suits you?"],
  [/\b(available|availability|vacan|space|move in|move-in)/i, "We still have a few rooms available for the new year. Tell me your preferred room type and I'll hold one for you."],
  [/\b(wifi|wi-fi|internet|fibre|fiber)/i, "There is uncapped fibre Wi-Fi throughout the building, fast enough for online classes."],
  [/\b(nsfas|bursary|funding)/i, "We accept NSFAS-funded students. Please bring your approval letter and ID when you view."],
  [/\b(lease|contract|agreement)/i, "A written lease is signed before you pay anything. I'll send you a copy to read first."],
  [/\b(hi|hello|hey|good (morning|afternoon|evening))\b/i, "Hi there! Thanks for getting in touch. How can I help you with the room?"],
];
export function demoReply(body: string): string {
  const hit = DEMO_RULES.find(([re]) => re.test(body));
  return `${hit ? hit[1] : "Thanks for your message! Ask me about price, deposit, viewing, availability, Wi-Fi or NSFAS and I'll answer."} ${DEMO_TAG}`;
}
