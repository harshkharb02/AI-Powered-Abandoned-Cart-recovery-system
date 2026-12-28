// Fictional training scenarios. No contact information or service credentials.
export const carts = [
  ["Aditi", "Trail sneakers", 3499, "Will they arrive before Friday?", "Express delivery reaches you by Thursday. Shall I send you a checkout link?", "Yes, Thursday works. I’ll take them.", true],
  ["Meera", "Linen shirt", 1499, "Is it available in sage green?", "Only blue is in stock. Would you like that colour?", "No thanks. I’ll wait for green.", false],
  ["Kabir", "Canvas backpack", 1899, "How much is shipping?", "Your cart qualifies for free delivery. Would you like to finish checkout?", "Yes, I’ll place the order now.", true],
  ["Arjun", "Running cap", 799, "Can I pay on delivery?", "Yes, choose cash on delivery at checkout.", "Great, I’ll complete the order.", true],
  ["Nisha", "Travel mug", 999, "Does it fit a cup holder?", "It has a seven-centimetre base. Would that work?", "That’s too wide for my car, thanks.", false],
  ["Zoya", "Weekend tote", 2199, "Can I return it?", "Yes, within 14 days with the tags attached.", "Perfect, I’ll order it.", true]
].map(([name,item,price,question,reply,answer,won],id)=>({id,name,item,price,question,reply,answer,won}));
export const initial = [3,4,5];
export const money = value => "₹" + value.toLocaleString("en-IN");
export function summary(ids) {
  const calls = carts.filter(c=>ids.includes(c.id));
  const wins = calls.filter(c=>c.won);
  return {calls:calls.length, wins:wins.length, rate:Math.round(100*wins.length/carts.length),
    revenue:wins.reduce((total,c)=>total+c.price,0)};
}
