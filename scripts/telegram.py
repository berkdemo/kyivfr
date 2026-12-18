"""Register the site webhook for a dedicated publishing bot, without logging secrets."""
from getpass import getpass
from urllib.request import urlopen, Request
from urllib.parse import urlencode
import json
import re

endpoint = "https://the-kyiv-frontline.chivalrousvanilla3.chatgpt.site/api/telegram"
token = getpass("Dedicated Telegram bot token: ").strip()
secret = getpass("Same TELEGRAM_SECRET as in Sites: ").strip()
channel = input("Public channel @username: ").strip()
if not (re.fullmatch(r"\d+:[\w-]+", token, re.ASCII) and
        re.fullmatch(r"[\w-]{32,256}", secret, re.ASCII) and
        re.fullmatch(r"@\w{5,32}", channel, re.ASCII)):
    raise SystemExit("Invalid credentials or public channel name.")

def api(method, **params):
    try:
        req = Request("https://api.telegram.org/bot" + token + "/" + method,
                      data=urlencode(params).encode())
        with urlopen(req, timeout=15) as response:
            result = json.load(response)
        if result["ok"]:
            return result["result"]
    except Exception:
        pass
    raise SystemExit("Telegram API request failed: " + method)

bot = api("getMe")
hook = api("getWebhookInfo")
if hook["url"] and hook["url"] != endpoint:
    raise SystemExit("This bot already has another webhook. Use a dedicated bot.")
if api("getChatMember", chat_id=channel, user_id=bot["id"])["status"] not in ("member", "administrator"):
    raise SystemExit("Add the bot to the public channel first.")
print("Bot @" + bot["username"], "channel", channel)
if input("Register this webhook and stop polling for this bot? [yes/no] ") != "yes":
    raise SystemExit("Unchanged.")
api("setWebhook", url=endpoint, secret_token=secret,
    allowed_updates=json.dumps(["channel_post", "edited_channel_post"]))
if api("getWebhookInfo")["url"] != endpoint:
    raise SystemExit("Webhook registration not verified.")
print("Webhook registered. Verify delivery with a new channel post.")
