// Fictional demo data. All names are made up for illustration; e-mails use the reserved example.com domain.

// Shared password for every demo account. Override with DEMO_PASSWORD in server/.env if you like.
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "Demo@1234";

export const demoUsers = [
    { key: "aanya", fullName: "Aanya Sharma", email: "aanya.sharma@example.com", bio: "Product designer. Coffee first, pixels second.", statusMessage: "Designing in Figma" },
    { key: "rahul", fullName: "Rahul Verma", email: "rahul.verma@example.com", bio: "Full-stack dev who loves clean APIs.", statusMessage: "Shipping a new feature" },
    { key: "priya", fullName: "Priya Mehta", email: "priya.mehta@example.com", bio: "Travel, books and long walks.", statusMessage: "Out for a walk" },
    { key: "arjun", fullName: "Arjun Kapoor", email: "arjun.kapoor@example.com", bio: "Backend engineer. Mongo enthusiast.", statusMessage: "In a meeting" },
    { key: "sneha", fullName: "Sneha Gupta", email: "sneha.gupta@example.com", bio: "UX researcher. Always asking why.", statusMessage: "Analysing survey results" },
    { key: "rohan", fullName: "Rohan Malhotra", email: "rohan.malhotra@example.com", bio: "Cricket, code and chai.", statusMessage: "Net practice at 6" },
    { key: "neha", fullName: "Neha Singh", email: "neha.singh@example.com", bio: "Frontend developer. Tailwind fan.", statusMessage: "Refactoring components" },
    { key: "kabir", fullName: "Kabir Khanna", email: "kabir.khanna@example.com", bio: "Photographer and weekend hiker.", statusMessage: "Chasing golden hour" },
];

// minutesAgo is relative to the moment the seed script runs.
// state: "seen" | "delivered" | "sent"; replyTo is the index of an earlier message in the same list.
export const demoConversations = [
    {
        between: ["aanya", "rahul"],
        messages: [
            { from: "aanya", text: "Hey Rahul! Did you get a chance to look at the new dashboard mockups?", minutesAgo: 2880, state: "seen" },
            { from: "rahul", text: "Yes! The layout looks great. The purple accents really pop.", minutesAgo: 2870, state: "seen", reactions: [{ by: "aanya", emoji: "❤️" }] },
            { from: "aanya", text: "Thanks! I was worried the sidebar felt too heavy.", minutesAgo: 2865, state: "seen" },
            { from: "rahul", text: "Not at all. Maybe collapse it on tablets though?", minutesAgo: 2860, state: "seen", replyTo: 2 },
            { from: "aanya", text: "Good call, I'll add a drawer for smaller screens.", minutesAgo: 2850, state: "seen", reactions: [{ by: "rahul", emoji: "👍" }] },
            { from: "rahul", text: "I'll wire up the typing indicator this afternoon.", minutesAgo: 190, state: "seen" },
            { from: "aanya", text: "Perfect, ping me when it is ready and I will test it.", minutesAgo: 185, state: "seen", reactions: [{ by: "rahul", emoji: "😂" }] },
            { from: "rahul", text: "Done! It is on the staging branch now.", minutesAgo: 25, state: "delivered" },
        ],
    },
    {
        between: ["aanya", "priya"],
        messages: [
            { from: "priya", text: "Are we still on for the weekend trip?", minutesAgo: 1500, state: "seen" },
            { from: "aanya", text: "Absolutely! I booked the train tickets already.", minutesAgo: 1490, state: "seen", reactions: [{ by: "priya", emoji: "😮" }] },
            { from: "priya", text: "You are the best. I will pack the camera.", minutesAgo: 1480, state: "seen" },
            { from: "priya", text: "Also, any food places you want to try?", minutesAgo: 60, state: "delivered" },
            { from: "priya", text: "I found a lovely little cafe near the lake.", minutesAgo: 58, state: "delivered" },
        ],
    },
    {
        between: ["rahul", "arjun"],
        messages: [
            { from: "arjun", text: "Quick question about the message schema. Are reactions stored per message?", minutesAgo: 400, state: "seen" },
            { from: "rahul", text: "Yes, as a small array of userId and emoji on each message.", minutesAgo: 395, state: "seen" },
            { from: "arjun", text: "Nice, that keeps reads cheap. Thanks!", minutesAgo: 390, state: "seen", reactions: [{ by: "rahul", emoji: "👍" }] },
            { from: "rahul", text: "Can you review my PR when you get a minute?", minutesAgo: 45, state: "sent" },
        ],
    },
    {
        between: ["sneha", "neha"],
        messages: [
            { from: "sneha", text: "The usability test results are in. Users loved the new onboarding.", minutesAgo: 720, state: "seen" },
            { from: "neha", text: "That is wonderful news! Any pain points?", minutesAgo: 700, state: "seen" },
            { from: "sneha", text: "The password rules were unclear to a few people.", minutesAgo: 690, state: "seen", reactions: [{ by: "neha", emoji: "😢" }] },
            { from: "neha", text: "I will add a live checklist under the field.", minutesAgo: 680, state: "seen", replyTo: 2 },
            { from: "sneha", text: "Lovely, that should fix it.", minutesAgo: 120, state: "delivered" },
        ],
    },
];
