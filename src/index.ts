import { App } from "@slack/bolt";
import { config } from "dotenv";
import { VercelReceiver } from "@vercel/slack-bolt";

config();

const receiver = new VercelReceiver();

const app = new App({
  token: process.env.SLACK_BOT_TOKEN!,
  signingSecret: process.env.SLACK_SIGNING_SECRET!,
  receiver,
  deferInitialization: true,
});

const messageCounts: Record<string, number> = {};

const TIERS = [
  { min: 100, name: "ABSOLUTE BUMMM"},
  { min: 40, name: "Certified Bum" },
  { min: 20, name: "Pro Bum" },
  { min: 7, name: "Casual Bum" },
  { min: 2, name: "Mini Bum" },
  { min: 0, name: "Not a Bum (yet)" },
];

function getTier(count: number) {
  return TIERS.find((t) => count >= t.min) ?? { min: 0, name: "Not a Bum (yet)" };
}

(async () => {
  app.event('member_joined_channel', async ({ event, say }) => {
    if (event.channel === process.env.CHANNEL_ID) {
      await say(`HEY ALLLLL <@${event.user}> JUST JOINEDDDD!! WHAT A BUMMM!`);
    }
  });

  await app.start(process.env.PORT || 3000);

  app.logger.info('BOT UP AND RUNNIN');
})();

app.message(async ({ message, say }) => {
  if (message.subtype || !("user" in message) || !message.user) return;
  if (message.channel !== process.env.CHANNEL_ID) return;
  const userId = message.user;
  const oldCount = messageCounts[userId] || 0;
  const newCount = oldCount + 1;
  messageCounts[userId] = newCount;
  const oldTier = getTier(oldCount);
  const newTier = getTier(newCount);
  if (newTier.min > oldTier.min) {
    await say(`<@${userId}> ur bum tier: *${newTier.name}* (${newCount} messages)!`);
  }
});

app.command("/bum", async ({ command, ack, respond }) => {
  await ack();
  const subcommand = command.text.trim().toLowerCase();
  if (subcommand === "status") {
    const count = messageCounts[command.user_id] || 0;
    const tier = getTier(count);
    await respond(`ur bum tier: *${tier.name}* — ${count} messages sent.`);
  } else if (subcommand === "leaderboard") {
    const sorted = Object.entries(messageCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10);
    if (sorted.length === 0) {
      await respond("No messages counted yet!");
      return;
    }
    const lines = sorted.map(([uid, count], i) => {
      const tier = getTier(count);
      return `${i + 1}. <@${uid}> — *${tier.name}* (${count} messages)`;
    });
    await respond(`*Bum Leaderboard:*\n${lines.join("\n")}`);
  } else {
    await respond("Try `/bum status` or `/bum leaderboard`.");
  }
});

app.event("app_mention", async ({ event, say }) => {
  await say({
    text: "dont talk to me u bum",
    thread_ts: event.ts,
  });
});

//(async () => {
  //await app.start(process.env.PORT || 3000);
  //app.logger.info("BumBot is up and running!!");
//})();

export default { fetch: receiver.fetch };