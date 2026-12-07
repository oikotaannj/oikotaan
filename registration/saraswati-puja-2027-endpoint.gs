/**
 * Receives registrations from /register/saraswati-puja-2027/, writes one row
 * per family member to a Google Sheet, and emails the family its total.
 *
 * Setup (signed in as the organisation account):
 *  1. script.google.com > New project, paste this file.
 *  2. Prices are not set here. They come from the event's Registration section
 *     in the site editor, published at PRICES_URL. This script recalculates
 *     the total itself from those and never trusts the browser's number.
 *  3. Run setup() once and approve the permissions.
 *  4. Deploy > New deployment > Web app. Execute as: Me. Who has access:
 *     Anyone. Copy the /exec URL into src/lib/registration.ts as `endpoint`.
 *  Re-deploy (new version) after any later edit to this file.
 */

const EVENT = "Saraswati Puja 2027";
const ORG_EMAIL = "oikotaanassociationofusa@gmail.com";
const PRICES_URL = "https://www.oikotaannj.org/register/saraswati-puja-2027/prices.json";
const GROUPS = ["adult", "child", "little"]; // per-person age groups (non-members)
// Non-members pay per person by age group. Members pay one flat price: the
// family price however many are coming, or the single price for one person.
const MEMBERSHIPS = ["non-member", "member-family", "member-single"];
const PRICE_KEYS = ["adult", "child", "little", "memberFamily", "memberSingle"];
const MEMBERSHIP_LABELS = {
  "non-member": "Not a member",
  "member-family": "Member family",
  "member-single": "Single member",
};
const LABELS = { adult: "adult, 16 and over", child: "child, 6 to 15", little: "child, under 6" };
const ZELLE_EMAIL = ORG_EMAIL; // the address registered with Zelle
const MAX_MEMBERS = 20;

// Zelle QR shown in the confirmation email: public/images/zelle-qr.png. To change
// it, base64-encode the new PNG (macOS: base64 -i qr.png | tr -d '\n') and paste
// it below. Set QR_IS_PLACEHOLDER to true only for a sample that must not be paid.
const QR_IS_PLACEHOLDER = false;
const QR_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAlgAAAJYCAAAAACbDccAAAAAOGVYSWZNTQAqAAAACAABh2kABAAAAAEAAAAaAAAAAAACoAIABAAAAAEAAAJYoAMABAAAAAEAAAJYAAAAAIxUoKIAADNLSURBVHgB7V2LkuQoDpy52P//5bkykAJJyIANLpetudgxSJmpB1p321fd+/ffH//jHZjfgf/Nl3RF78CfPz5YPgVLOuCDtaStLuqD5TOwpAM+WEva6qI+WD4DSzrgg7WkrS7qg+UzsKQDPlhL2uqiPlg+A0s64IO1pK0u6oPlM7CkAz5YS9rqoj5YPgNLOuCDtaStLuqD5TOwpAM+WEva6qI+WD4DSzrgg7WkrS7qg+UzsKQDPlhL2uqiPlg+A0s64IO1pK0u6oPlM7CkAz5YS9rqoj5YPgNLOuCDtaStLuqD5TOwpAM+WEva6qI+WD4DSzrgg7WkrS7qg+UzsKQDPlhL2uqiPlg+A0s64IO1pK0u6oPlM7CkAz5YS9rqoj5YPgNLOuCDtaStLvpfbwv+9gIZDr9F3mLD/0cByBP0yE1mWKKB7z4UGFg2nw3xpcPacyFF525bXuD6gSkvBJY6VtoxAKFBz3ByZVPPSgsZLL9jGY05ZO5uezdQpnGYKIVW732wVnf4pfo+WC89+NVl+2Ct7vBL9X2wXnrwq8v2wVrd4Zfq/8hgDT8MDROmnP/BZ/gpsWsi3+lCyKT7PRbl3ZdsR4s3IQ2DPDxpDzOlwRfarS2BAVlO/+wMPOyShz1oaQ9zUz4BQf/gObVwcC3myJxkzobIAhp27ElTGchTLkAvbY318B2rLxOcx070TqEDNe0EtV2NOCJbhRZ+O070gI9r91xxYRVVGTj+z98cMHha+ETvhJXBhgerJPvaO2B1wAfL6ozbT3XAB+tU+5xsdcAHy+qM2091wAfrVPucbHXAB8vqzFK7eswST2tLg18iftFgqUbK52sUS0AscAXg5PWwXCD+w/krGTgG0yPBQR7gyAPXnEZeAXvtdfwFKfKrZ44KgcKV7JmWVx8Q+UEgS4CRm0iwRAN2xDYXCUk6BhD+LBxX0o69kAHNcBf1KkSgwgodIZ+3AICQPZsF3my1Vpq/Ifv5Snf2HaueoAr7dUNvy4x6eum9uNwPzjDCZ/htV7MH67aFemLXdsAH69p+vybajwzW3b4k3C0fY16/mOY3Bot/GxF6UjHxXokW/RME4ebc6k4IiKfUpl4CNHEpjIqGnKRD4KUbNHU1gCK/f7JvSmea4fhT4VgKVOHWge2fZDAaosUb+IZb6+GJhxJDRhVozZR50RsKkcaPq1Wg4YcZitinVLQ5AeBAymkv6PAuvF50x5L1ouHXF7ywl9dJ63ZeF7sz0kWD1ZmNwx7TAR+sxxzlvQrxwbrXeTwmGx+sxxzlvQrxwbrXeTwmGx+skaO0n8bi4y0ecnEd0X4Y9qr3WLptofk4qXwSsIAQX+lJK70Hi++JtBt08XYqxyEAFiwfGHOcbOErrsh3HJl2LNcKfvNnM1aMVdHVfjADGG5mrMjMM93kjoXCdWG2p8B296tLrRBuLrsj15V0PsGizXX6jrWemPzxrx2Bk66bDNbJKpx+uw74YN3uSJ6RkA/WM87xdlX4YN3uSJ6RkA/WM87xdlU8bLAmPE7d7oh+M6Hjg1V9nm1/kIwdPdsYDdwwGZdXES6zkP7ilVBVP+O3Vd5VwZcZZVUHAvNSkqD9Qb9qxKqxM5cTL0gPhuUVd6TJCdhZ0ZM/u/NqiwV6JW7dxemgaSy3KFZ2B1feSkXBBFCYJYv+/QE+VppZeQWquDYBAt/aHr9jtZTd/+oO+GC9+vjXFe+Dta63r1b2wXr18a8r3gdrXW9freyD9erjX1f88GDl59l1SbnyzTpw4NDH32MdCMLalF6YJBm8PiFV7t6Ym4Xc8oUN+AiBPQhSTvrpQ3U8H9Ahm1IAuzDzJQDgY89RHTspIPZimxuEgAAgVNrDLczYTrwO37HOxkZp8YqdUs2OvNpAfJcbmgSkO02kbHOhA0a88l2ZVZDQOiWkUIW5RQBOXk1edJhu0kEhyQCCf9CPOuSL3+zA5Xes32yTZz3aAR+s0Y45vqsDPlhdbXLQaAfWDhZ9C0kLyg/fTpLBWjCg1gk0wtACagYB7uLaQAZ3A5PVbKDlsexRU9QFMK45sLECMH+sCRaDYJj7Wd2vG/olqzkRXbSoCubGjUF0csEi9LCFm/DtRYMy5ga6P5/EiASigy/Sh1+Yi61AiO0HqC0F+/xy7R3rfH4vV1h8+gu764O1sLlvlvbBevPpL6zdB2thc98s7YP15tNfWLsP1sLmvln6RwbLeOq+/cldlfdVcfob/vfsA20sqabyd+9VSeoE8agzsJBhv5YAr2HxH2z7XLHclCCfVf+W7mzuXGW9TxJ58/lUxYBsAd0kKmfCKyzjFNwt5ezi+VjlcOGE+pczEP4sbwnCniVgGbsisIoYHcpM6sIPHeoMGYhRX8QIvWiSJ7FuJjHYggoMOnzHgL0bkuAEniaBuPlD4R7acbG8U3y4ElP5m4oQOPmlUAWGbvPanWFTyQELOhAP9vjx/jk5WAtKcslHdMAH6xHHeL8ifLDudyaPyMgH6xHHeL8ifLDudyaPyGjZYF311HfiweURB3iuiHWn1P1BP1VA60RDzgD1F1BnwEovarIhrKCfzSpfYQBSMLEFGjDsR69Sr/gJyS4pxFc6LXYnQcAQrqXe9i+7Y7VDH0KgEbgeEqmRoqCSVYYad8Q2XXAkeBM7L7tfG6xmaxxwjw74YN3jHB6XhQ/W4470HgX5YN3jHB6XhQ/W4470HgX5YM05h+7n9G5gyGsMPaeUOSrHB6t8Ms0/YFtk9fdP/ZfmbM36eDb+PyB0A/9+XNqag8qQH+wmFswZVaQTltqzRdm46ZNMKunI+LcJM/IWaDNsQXWmCf8vSm9/pz95xeXgR4yYVkaHdqBbAJfXlM6WC1i4BljMs2QwNxyprFDZx4Z0ttW2znsQrOvZD/pZukUvN0hOiMoJJtqZOtGR+XUg6bSARCcGLDwfQ4dY8JMhyMAKzW3m6n80kuEsWgIRm3CwkCEgYaU0yJAsec/CfzZByHZLuNofv2MpqTsYTnRiKP2zcc7yh5ItwHQ3K2xrlg8brDVNctXxDvhgjffMGR0duGiw+Jf+La/4xaD3S4Lmd9R2Y8jsenr72N2S0wl2f/OeIskKtLm0VNKTArFUG8g9FXYAaHviKYewZ/mAzNt0BIpv5rs5DHTSChceoYNQYfXEKWPmNY+e7caqN70KffSOZWSWzXn1idadmAbCgmvMnakHk7Yws3RjjyuXj0GW/s0DIo1WSM5qoW1/eBtjuyd6RgdLhO5tjKD9zvbxBa46ipODtSot1/31Dvhg/foJ3jR/H6ybHsyvp+WD9esneNP8fbBuejC/ntaswVr39MSftDvjWDBt5/LnjrNHS2fQE1OwxLZHAZieHIE9c+3+8S8khJqwR3Bpj3ug4AWarnDsADcXYLQCnoTSIgOZxzBvGCjtQLIUQCDlxMiSwWwFJjMWG/iFDswFclsa5lyN/ekEESAKa70AI3OVJHLi28N3LIrJ9QZ3SqW3AkWMgcfMg8megRuJnZGcye1te3/Mw4PVH8KRb+yAD9YbT/2Cmn2wLmjyG0P4YL3x1C+o2Qfrgia/McSXB6v3acTG2Z4px7lYfkqOtsgXn0W732Op7EPS6HuuAKvowU6xYYAA9tY14Sp6vQpJGfCkhK2KW3fUrRu5ktnHWsPXbCo85CSYpw1UJVIg4mcnpMoWruBmOjdusKN/Jt2xapkfTWmPdzqOFLA6KXF7SY35upSttESorJVXAhK2FbmK6QPdl6lJW7ZJg2XJv91eP74TXYknP+/8T6SyT/XB2u+Pew92wAfrYOOctt8BH6z9/rj3YAd8sA42zmn7HfDB2u/PSe+Xv8v+YvjRwZr+mGOcXKslLb8ha5sXF0b50qKeSsOdSKPJatWWgmC04LqY0Z+EzgohNAUUieD9mzLTezntydJsRSGC1aABpN3Bk80A0hsbMsSgQMKMfUoJZsqQ+8nNzYTOCyANINxEIBz3KDMZiCkWQ3wO3pSa+gg3escC7/RV53xacoKA6tuiNBfJTujALImvDdasAlznnh3wwbrnufx8Vj5YP3+E9yzAB+ue5/LzWflg/fwR3rMAH6yvnIt6+vxKFiuDdn/Q7/Mry3k3rCfmaBe/FR3vtT6lbCofKXwGLRZXSIOPqv/9/fwPG7DIsIl9NGm/bbZ/QPjstnUUJWN1oSoMqMRMgkUqSSMFjDuEVb/4HQ4K/DFsTSjsMVBhIOy2CF5UlnJiALXZElNGadiUgmqCInHF5LlKmcq+LK3i3jHx6igTmMkQJWDOxZIlAAgOMxl4CsodDYRW/kCHtdACg1wwRAyZQeFuWMXEEqiXTjokFCUUn4DBT24VkBtoR3SKky3bioBcme84pbG76EshZdhIp9ttCBrmbtm3Auf37aLBeuuBvbduH6z3nv3Syu82WL33ZPqmgBa8TS0dg8ZFLty18uWprM/+dITup0JeGe2QADVGGQhaXXTAP9JAlSvIBR+Fh5V/k5r55MeCXEGCdnBbVx2QIZUO4aWHHIzf2kiVokN1KoVhTLJSu5g7SwFouDOQVifvWP2BKCJbdPC3mlAX4/7mRpQitqtqMsJ0tJ9nZOhwUNidHKyK4itM/Q1+RTsqRfpgVZripvMd8ME630NXqHTAB6vSFDed74AP1vkeukKlAz5Ylaa46XwHjg8We1TVT0nMnfM0zPo9jFbMIsOrXjEru9r7s1oSdhxSpkWN32GzQ3SQFURmI/Zi29uGLczxTzeEJHWZPBfyc3OIvP2lzEQI8gQhsyLEd1zKTATSiQsbyD3Er5vJynG0Q1TCwSCvxAAyGvhOkvIeOP2mjzwBTGF0x7PY1NXxO9ZQGrzMHWo3EBq5ZbDc6Xo2u+F23Kb4iwbrNvV6Ihd1wAfroka/LYwP1ttO/KJ6fbAuavTbwvhgve3EL6r39oPVei4K/hboeDN7lXtxxzPZZaqnTyOf/ONMu3ITnN0f9EupFwmrYng6wV3AubfyCksAdqgM2cJ9/LVMlW0zZK282g9m4KBU+3E1JkgblQ954qIeSLPquLr1o5wETL/Ion87esfKleRVNVrDXeWUxlmlbjrdWmeTpgIQEdfTwhCiCMaiF5fop/My0vjzZ3SwTCF3/HIH5g+YD9Yvz8ONc/fBuvHh/HJqPli/fHo3zt0H68aH88up+WD98undOPfRwWo9zpKfFjOKzw8tedWpywmNrBruzpAD7zeMNyE6D15GdyItoA7UYvT6u1+QNlLQ7mBp9UPTVOJCQmzTycBa0dtcFbOKwzEQVLBdA9eoQ4NyBqZVjpddjJ8AhpcqhI6QzTQBgANmxBR8mCkOGazF6B3L0nH7uQ7ggFsnJwfAihpxvWitcpbvL0h1T90yowN+x5rRRddQHfDBUi1xw4wO+GClLtI3OWe6evx7mjNRbe7Zok7wjw9WT9BWo3c0EhWfO7GalxT45QNuffColZkVr2FXsqhwcwRn+AtWrWZ7NLa0pMD003y8IRXVRCg1KusKsYKqmSiTmrO0IREeClb9MEOeUuSz5nzh/GwNHmjkhkErMEvEZ3CLDz8Y2CdRZVaGCISZcsk63EV2bq7wRAZxS3QQDBm4ZX8J3hAiNxGyYn11/I5V11tk7a5Hxh8kUgOh08vvxUH38dcfGazHn8PjCvTBetyR3qMgH6x7nMPjsvDBetyR3qMgH6x7nMPjspg0WPqhSFvO9A5Pa7gOahGNFoMCt4HPbautZns6W9H9Hgt6/Gh642eWYGRHCiD81nut5vuwer6w9l95Pna60cPRnyiK0IisBPbxJD/I21fNXtKHqTvOpDsW4o5eVeJKoLsSxfyC4Xyy7YZ8oawjIb88WEdSds5lHTgx5j5Yl53SuwL5YL3rvC+r1gfrsla/K5AP1rvO+7Jq7zZYvc9VvbirGnni29yrUrw2zvBgrT3R6epzD9xUMx3DBZlK185FiKZz6S+n++cKqa6krYNGhGUnfn3Rm7GB644KvibAI/LTwAAA2nBnkQSUOPABzP68+vgkLL1x1WboiCvEMgEWAWxsM78BJPfwHQvM8VBg3uJ6Mv2TdD0whuCxMaAOn6STzoHF4cE6EMspL+qAD9aLDvvKUn2wruz2i2L5YL3osK8s1Qfrym6/KNbtB2vRg80i2cOTsyYf41nzcJYDxO4P+qXKc6rBkLfVmO12QaCFBK4aZsco09ZxkrJ2RNW6m9LJNDIF3k7cAMw8mfzmzl5ShYmz4YaXxOAgQ3WhaBLVJyNZ2370jtVMhQVp5tUEJLleHIu+bSJxhw4XrkohGhpuBAIbbcIV9s81KFXsCRLcOppNCDxNKCLayxat5beVhwdrR8pdN+pAYxDXZzp6x1qfkUd4RAd8sB5xjPcrYnSwxr7q9t+Qx3SP9/FwnMPEkGt/I2JpvdGgi+vxxsxmdj8VDgfmtVKnDDPks5sYcMVrAghvpiU0+YOHdqRFBHKRhTBhQX5mJjC5eRzyM1ZtkwSIQIIRTPYat9+WVSEYLdhppcwIvgQUVk0jy+gdi4itBU+5OyEC0oIHgiyu3Nu/M+T7BSYhkQeuk2Rny6DduLb1lw1WO7QjntwBH6wnn+4Xa/PB+mLznxzaB+vJp/vF2nywvtj8J4d++mD1P8Y8+ZS/UFv3e6y/f/5th1Q8FpdnJs2ffaFcLIv/456JUemkGsIlc5bPbmKExceeQQhCEoULNBL6GP5thO2vCi5pCU/BRpAPIlg/e5i2WIJI4UO4v/+2/yXe5qJObQltQtFNIhSXLB8KGYN45CBOEOVJbDEgzz0BHJSjaMpgM0erhm++6h+qpOotjMieKoIhYpSZDIXGtiSaASA/4xGY3GRhONoQLlgqYA74oCqYjQscd8Ma1MNfwW+YM0qtiGHoczPSkVbK0qpCxU0MJURASixYbBwRxOLpXwpFuT+/NU7YMH+xXB+sLzb/yaF9sJ58ul+szQfri81/cmgfrCef7hdr88H6YvOfHHp4sPhjKFpzv6cSZGZc62VocC9OM09Z0E9cSSzmo7JSBiLMWYzrj/8aI8RQNccSYA4wbGrVCYCQxdZ8vyQkM1445NYEBkdO2MQJQTAYPZPTCqgPmQGzGCgJWRAiBv7aLqvklRGG3njFAFw1s+mNKEwJqNKCX12H71hKYc9g5y1ZEtlfQVCSdClP+15gL66ep7L2ylGecnFaQAoe2/ensXawjmXvrAd0wAfrAYd4xxJ8sO54Kg/IyQfrAYd4xxJ8sO54Kg/IyQfrAYd4xxKGP4+Vi1DP1Nllfm4IDkCjBvusWvrAXXqw3T7olknlZ9o+dnr4TZ+Vg2rlmpIlRoIkM5SwpZAw6M8AIr8oxHdEr3w8ChkYCVUYWwSwYrTdvz/C6BmyZ/j4OUS4DOGx7Jh+2pwYrE0B+WVpZKo9EQN/pNIuC6QV8W1IwQG6Cxx4YBQiu8uorFg8oHKTJMeRmRpIfiFB9kzZVkAZ7gLBedaOdCAcgYbZUint/qWw7Mb31vxAW3mMoVtqH/90Qf/9WB1dd8iBDvgd60DTnNLugA9Wu0eOONABH6wDTXNKuwM+WO0eOeJAB04OFj2PqtC2p4TOfxop1WeuuzLtK7qW1nFmTW3YZoTvKroerPs9VqI3M6gDcobkz6Z6ZsxKLGYNm6ADf0sUOJJpEQgYFyZfOQSRx9lBc6B+Mxr8xBdoCZdukdRnS0rJ1WZojapl9I5lBJb5VWMtMRoJGbEUelbiSthIIJrH0LtS3DkqPKt8nsW2Gx0sreAW70ClAz5Ylaa46XwHfLDO99AVKh2YNVjrvlhXktam3u8tdJraotWzRcUBHdcMPbZSAYSM8Muwci/YaivklP+4YfSpMD9GhJx0Ia1UOWMHzYAKR17hgZ3MMLRaRIQIVDTuV+4kz1FFTItAEINJPOYnK9HVguHp1Lg1k0iQAGTZQGTNjNZq1h2rFWfYzwrTbKPUBkvrkOU4kyQOHUDB3lsa9e5Rar6/RpkNeYNViwDbbQcLCfr1Nzvgg/Wb53b7rH2wbn9Ev5mgD9Zvntvts/bBuv0R/WaChwcrPkc0niYu78nd8uluwFjiY+iOJA489jVUu99jIXS9Jngb0T7uOt/kJWGbFQC2WwgXeUrO5sq2AigkxDZTNodJI5hEkEPoHtty9azN7T3aG1ezsmJL4/Adiwv3B+S85u5fl7LugCGc1fKqgHbrEIfLdPA5oRhlkjyz4Ood6ewG42obtF9x0mDt5ufOF3bAB+uFh35FyT5YV3T5hTF8sF546FeU7IN1RZdfGMMH64WHfkXJkwar/zG0HxnLj/gWq+Vf1srewL24uYkiKq5z1XfVun/PO95ptHIEjkctWMWyfCMJPHPDSC9QsrrAiS0RM4FMcQGCCUj4uh9sSiyiFbiCC5hsF2lFwayTgNmg8LsGHaeupHG7sh3OSXesjkhTIMMNGCZMSZNE6sdI7soiJKyyVoYK84xpPM9WtB8brFY57r9LB3yw7nISD8vDB+thB3qXcnyw7nISD8vDB+thB3qXcu42WKsff+7S98fnMTxY8x9M79FjPtF815thpTfKJAwqUPALUG988Vatn6aRhzOAVPcLUhDw0bTUESSgGhQ/EwY3sfMiuDSNAIzawpGfsTat4FHW/GqWM2lHadDCEkqASojgsezQTREzLK82CHY8MVghUpkoDuH0QKvXw2lZf3g1fMdChJiBnUelFFC7rrYyp3Mc33Hkud3ZehrRF8vr6KsDHh4snapbvAO5Az5YuRe+mtgBH6yJzXSp3IFlg9X6bif6W6icaN9q3XcOszPtq6cXpepupmsAuJAB6smq+6kwRewPZSG5Pe14PVvisHB4Lsmwg0bAgMtW0PTv8wkYchOfFnCRobbIgbi3JLNABEvMErj5tCBHKD93k7xeGECeRwKpKFpOWkbvWAdC8JD1eurWjXk6IA+PnR0wIBpuqHRfiyrC0tQvgHVxzlRw7q5L9Fi58AHV0cHqSeq9GH4c7+3Dp3IfrFcf/7rifbDW9fbVyj5Yrz7+dcX7YK3r7auVfbBeffzrij85WHgMwrWdaD+yqjVMHyMAjev81x1ZuVqfMI6hBTlvC5limf3Nlzp434BrQTWW3S9IDb7KUxkkMQGsFGG3dOr2HdZGgDvPifq9W0lXy2sLqwjSAYYNQ4RNQ0USCA5FMkQktnATHw4yqEUDAcUAw6bsoBKsG07eseqiPdZGfT0SZzAqfO7hkOxB2lAMDVbZa8hBy7R6vjZYBwt32o90wAfrRw7q19L0wfq1E/uRfH2wfuSgfi1NH6xfO7EfydcHKx3UugetH5mEyWkef4/V82CaT0ujN5+26vKyhvZtlqBBIKlIDkk2HIlveHXGBGRpyCxY8BKZgXlFRTEWNhQQhnRVdi4o0M03ogZ+X7Qkrb1jtfJQ3ShT61vzEHz3UVCGfVXAcZVoyy5we3UFCQBwFfzxrRJqZNpwywQgj6v06/3awaJ4g3UQzxe/2oGLButX2+N5H+2AD9bRzjlvtwM+WLvtcefRDvhgHe2c83Y74IO12x53Hu3A2sHaeTqNLgBwPVoGnjqbOgAagcDHVcKkXe4TvhFFqrb3w3GaGTQAMSDC4tpOlBDd/4VVMHiMnF6yK0PkZXPr1RyQFAeGIERWpCNfVEkAYxOpspDECqRtsqMJeQIKewpBbt2t7GLpkI7hZ2DaEIvamC0EYotu+Vl3LCSEq+5Iyo8ALN/eTasupa4MVqSWssVbYu/OWkUfK2MMrYLtGWYN1l4M972wAz5YLzz0K0p+2GAtvLf3nMbxL2E96gsx8/t2brB28mEutunqTz6ivPoQ2WYTGlfuCn8ZqJG/qtdIDLiGnGIrvDIoSqeh+6mwkTrczZMmYGeCFqzRAQrTwOVR5UDi8/gAGW4OLncgpni0LTHFmvQVMHjIauMKsc+ScGQmCbKwRSIARXwYGLi2OXfHqim6bbcD3Sezq7LcGdM8kawP1vIzemcAH6x3nvvyqn2wlrf4nQF8sN557sur9sFa3uJ3BvDBGjn3E09JI2Eqbwca9PHE6AVCQ/mou/s9lg6wpUYF1fMkd61Vm7NO47F6cRuLApJwtGBLfh05uzYhELLiZqU/5K77s7vuJx0KlKMX3AzL7myrr6p0yqLuzUoijoYLQGbK1fE7lg4qtalrxSJjelPsxWVlvaJcaaExxyz17LI1r+r6KiFlCLy6tSLZAKpfCyYkGnSB3tseH6w9VfeNdmDeiY5GXoT3wVrU2LfL+mC9fQIW1e+Dtaixb5f1wXr7BCyq3wdrUWPfLjtpsIyHmp2H7ejaAbCT6cURiRGK7IolYcOCEbhrb2fqRVJLtUHPkTuBLZj+zzTmEJVVK/0KBabx34+F3ENQbCBXXI2khFlsM18om7jAEODNBoJ0pb31Qgdw0OlNKRlyilboIroAb1tEqLiyCdEyOK8yqr3SOm1OiTjOH75j9RaIlMo0l63HgxllGOZlibeExwtjiifpTGtwMzxYg/oOf2kHfLBeevCry/bBWt3hl+r7YL304FeX7YO1usMv1X/rYPU+L93tMXFsTL+Y/fEP+sWk0wEZFdDxZT+Zthc6eaNe70D4X6baTSUdgMkQOLBuG+7ZLKV329f/cF4fJysVbEGFB2bsExdmJqWNqEt5UvuEKtQUHA7gAcAe/vb15B0LAXEVAZGXMIft5sv+vOJYQ5iDCp3k4HKFSLGM0MF30SJw75bnU7BUPoWvutwIFVIyKY8ZOIgrOEKe78rJwUIifn1kB/bHcrdkH6zd9rjzaAd8sI52znm7HfDB2m2PO492wAfraOect9sBH6zd9rjzaAfWDpb5OKvS7Ucq6jUG/oA0mm4TT/K0OFTWIHsQPpLSyQ/67YRq9pJzJZxqDg7acdK2a/k1I1igiLhpjy1YgJXv3LagCZfdkSDpkCmuHCIFYpyMwUrjCsnPUvkDUVkrwKiT4lQIPE73bviO1RsaHenO5CBwVpyoo9SUgacp3GLLsQO73iYPSPZBZxXw58/wYPUl6Ki3d8AH6+0TsKj+Hxmsebfo1MevfbFZdI63kz08WOKoxVZ8k1gcI5a4zumIDC/2Yns6ZtbLq48o25wOUgqIbo0GKvDFsgwg1wIm4kt0Zd/9VAhpEZEkkx0wMVkEy/ZAILglCyL8RIAjXeEXZmzJbfEBbFxJh3DaQq5tgXgZFix5y9B6A77wtPlmmEQVwthawi2/yG/+N+9WYiqwG57dgcNfCp/dFq/ubAd8sM520PnVDvhgVdvixrMd8ME620HnVzvgg1VtixvPduBrgxUfH9sPkW3E2RZcy4/P7Xh6vzb2ldG632PppD7NKU4drSpMmqItgCs6HIki/dhrRUHYtoVWsTSpxxz1jBBPerG3/Mgh+QGHWe4hA3+qWcKyW34oBAJgYA+G3MNuXo/fsbYUkEa5MkN1ObIigytzq1BGYBumO2+zNoYoVwVThr7ChGxBEoI2sOCw5fHBYjK+OdmB8ZM7GXA13QdrdYdfqu+D9dKDX122D9bqDr9U3wfrpQe/umwfrNUd/qZ+9yNBN7C7mtHByhnkVXewCUA8BuNavPGYoH68JsqHZ0GCtOB+K31DTpBPbFM+Ki1myFnkVW/M478fK0SggJQQWVgG5M7WACR7nfZBR4Tpznp8BeFIxC6/b9uzMCUemWjcTAzyk6W+0HQwuQfWPIDBwkG1EESsOXtsRohu3dE7Vk9OUzFGgb0xrEaQLC16FQPOYFnRhrRLsBGnhNTXh4l1uXHr7QdrvCRn3KEDPlh3OIUH5uCD9cBDvUNJPlh3OIUH5uCD9cBDvUNJTx+s+HSkn5HU85syxNPRzMWnxvPgu0/oaFBmlVQboShzDd3vsXo7bFQEunDDXH4WTxQYIIKW30eh1YlEekKEtkqIPHHREAC9AoOrqlM6K9wPp0SInDq2WZPrZHsU4d6PLQGUPTm0vSOZALnojkUF0qI3wRbueOk15ePp8TykTrEvlrUMjtkoOi3qOvL3ty9JJoS+aLDqZZ6wNhp4QvlJ1O65MYAnuvyrg/Wk439kLT5YjzzW7xflg/X9M3hkBhcNFn2xpkVvN42v/mSmRa/gGRxlT4tOtSa+CdgPRF2gxT6+6Y06J9SO/1xhaEWOjM5kyyd5GMtVoybGr2CVXxkiKYVOXkpEoclTibWZDL8yB2FltejajsSShMzbyA6vC7LbIFJmIk4mphX8cWuoKZY2zLpjUeIsBM+SuQ5uehWRT7xidzDofForIZSJq5WB6ReOVjzSF7xkr1uJVFvMGqyattte3AEfrBcf/srSfbBWdvfF2j5YLz78laX7YK3s7ou1nz5YB55nDk1DjHNVtHaKX38aPjdYlUZ2P9huzanwGz0bkq9oNfjKrQwVzcKUChqvq9DYlp1he+N0yokk8vYAf/gFKcWwiiLAlpcFyjlbK8hIBdjBi35ptQMnpJRNqeI/Fwd1edU0gUgAykcTgovMBBQ6sAOIvVUY+bmOYeagnd1x/rk71k5Ks1zHS9vNYJHsbszfc57o0u0H6/dOwzPeOuCD5XOwpAM+WEva6qI+WD4DSzrgg7WkrS46PFh4/u1q3RC4S3E66OoUxYMWwuNqvU4g//QGBEHKihZn4xz/uUIjBaMDdXQG1/1UHYAZBgtBeIO4ubJT/Cwd0Mpf1S9Qgp9CEoC7yVzJ7GPKYAXMrg9u31vVBoXpVJHnjMN3rHPhBHu4OrRF6MzfdgbKBeRVNZmGW3A6oxcDmAR6iSLegu1FgzXW1wV1uuTFHbhosC6uysN9vQM+WF8/gmcm4IP1zHP9elU+WF8/gmcmcNFgXfW0clWc3mGw8nn+w8zhwTJaY3WyfhK96IzLq7pit1Xl36Vsg2xPd0oFMKnJ3zpUIOpLVRWH/c2Cc/PlYbZd9wtSRW1kFkpsYApN6ggoylCAtyX5tw1I25r/STACMNoGJU+Vl40cRzJd5o8KEbJiWBGfA8gs4FKIcJxOLPKThS80rc7QOK6jd4fvWFqqYhnPpyLSYbLjxD7Vu9Uh/OOQ8brHGUaL1g6WEdTNz++AD9bzz/grFS4brGn31K+0pRV0enX2F/NWKjf1j3/znnpqdOJoxw251LVCFcDCNKm1H2UlimjkgoGQ/8oOwgoj9pUM/wUfgAUg2lXhQP79E5kFY1sir2zedJTVSCjjDABkMxAW6zp8x0JkXC3hqfZcT15NDfAR25SVuqwSALL/05yPDoYN8EquUQHADCDlYCKBIg5HZCZf1VHGj7fVwVww7LqB03+YgjpRyeoXTf2drFb3K+04WWal9uE7VkXDTd4B1QEfLNUSN8zogA/WjC66huqAD5ZqiRtmdMAHa0YXXUN14FcHa/5jjGpNMNBjXVjQjsA8D+XnbmIdXxiCZwMTnxb1FBvugqRfpBTOcqkqMmIQzvBDM+GAIhr8/AqYfoWZcAnQkPmASSkSTYLA8XR0GgKuZQHQHiEdtkCTT9CUvw7MMOJnE1HsBbFk22wKPMvuWK0Cor+FQpqta7eOBMo9All2+OU1H4H0xD3p0aKO67PaIkYehrkv2gdlB7Qklg2WFdDt7+iAD9Y7zvnyKn2wLm/5OwL6YL3jnC+v0gfr8pa/I+DXBuvsc0r9eMafXuo6LetVcVp5NPyqycbHZhoyR9xDg8XaqZLm4fMPGsHOCGzzQTBpMOi67y3ZDWTDTQGbCyEkD0y4Sznh+myFpQTX15wgW1lyNt/nH0A4sQQShBlPbLpfkCIGcsQ+XSll7jfMRCY/WRoLkm8wCRf0dsAcSNF3GISpLKAGOvZyeJSdDFEUfApBfu6BmawwENHQS34FJ6EAIDc3C/HqduiOVVXoMlKGXeifBakyuw+kG1jvjQpch11ovWiwLqzIQ92iAz5YtziG5yXhg/W8M71FRT5YtziG5yXhg/W8M71FRbMH6y6PJ/wpazgrTr/8pIbDE4EWc3MebiD9aGUzD0gj87QX20ImeMAq7FiCmfYCmb3BkbegM7x2V2Ew7lyVEotDRAWzXjACWJdpvxwFDzoiDpkpM7YAu3iNBlNkYlcASgFyw9iIB9jneviOFUPYgWxPET0vZQlyn5G1lY0eTGMQXsvl0Ta70bLsw4MlhXzvHSg74INVdsPX0zrggzWtlS5UdsAHq+yGr6d1wAdrWitdqOyAD1bZjenrs0+Z6ilMGXZT3gnPhXaAuwFs5+hgiQzwcT6e5hYuWLTZykToFrDNo7yIW+DuuFR5DyaZ+5dXpURTH4BEL37PeyljretBLTS3/8e39g4pSkQKDnfOJay0WfKxT8jMh4NPVcVPwG0BPwIzZ23DgaDzoDXevo2rVrAAICD2uQJBAjCaMzzBuDv/q5iAlX8RA6OpI7Lo347esVrKKtMWQfhP8mV/hfpttqpMSpwWe7kqugJ3ySjWRMPswZqYmkv9cgd8sH759G6c+8MGq/014h5nMfsr1Wy9813q/uY9pZ5PbltV6smA4K8gUtKbh4GjHSYQsU8sbOFOZrrAT4a4UGaLDx75FROIdE3A8PNfRBKYylZBlUGQUh4SJveC1XDTAVaqrJiE+O529I7FM20Fr/6u+yIfrlY48rIDksHWqpWnxWvbkV64rgtT+1dwSw7h24mOIs7WMjpYo/mtwp+t+yx/VV0t3bG8u+euG9jKj/y/OlhUgC/u2QEfrHuey89n5YP180d4zwJ8sO55Lj+flQ/Wzx/hPQtYO1jNh40mwHrOFt1s61iEYSYTOsdmUnM38elx7BlyagYnf40RZY4Ok+HsK5YsxOuVgbDnqLyTOvt4oPdRWV2sQKfilQGE5MhxgMyWAFVmGKKQQH+M3J/CaVhyqAvRGYWsCm8aZt+xKB9amKEPOc7KdvIPdLJajhUO+rhWyUeMdcG6tV/fKmNHYfZg7YRy15s64IP1ptO+sFYfrAub/aZQPlhvOu0La/XBurDZbwo1e7DOPn/8du8PPD2lgnv71ov7eh+H32N9PgNExeXVp45tww35ncqBhlOQjyjR/8UAIdTWuuyhRsYsiEE5/N1W218fclgTY1t8YiTPhmCuLZEYNgKjAIOwTVQKcpQ5yzPE3wJ+0kh/MYEQjBwhmYgr0gCBpxqsmyzcIfMtlWwIHcj1xF6U/iSytaM0hxRK5UKytixC1NyzbGWKfZrUHE41zKQJP7GiQWwJLheEIwcEyRAWGsf9xNLA4CIzATmfdgAaOLgJT4tI0P66kIEzzBRkZzH7S+FOqCtc9baxf2OvSOMuMfRgGJkZfTPQPeaHDVZPyY65ogM+WFd0+YUxfLBeeOhXlOyDdUWXXxjDB+uFh35FyRcN1vGnDvFggy2urR7FwBSeFi3eMr/IoLeOY/mIYMdESla/4OhPQpdR2uucB1a5kbAEFW3OFh7GsCc18jJ14+NvFWHQSCdjNhPc2dq9sqiVSLtxOF6pcjcSFtaQ9GZT9FyOoOwgM6dcrb1jiezsUobzLmuwZQWqf6vzCaXoenolteAe83icumol+lg9FYF6JLKuHSwK44u3dcAH620nflG9PlgXNfptYXyw3nbiF9V7+WDh20BcY53qu1Vl2O0HF9uFms5NY0cnuHb8TFfjxuphYmFT5+s4mrlZKuyheuqqu9bu1w2k0llMpZYowfkKpgwBr6x7M0CpbovA5DGDH4rZlVdMABvDncxJzgAhj8/VQsCOvBAWV9iBg926Am/5jUQgL+ohNfhNWTiG71jdyoiwe6WEd1E3dqId8YrdTsI/UnF3PVapw4NlCbndO1B2wAer7Iavp3XAB2taK12o7IAPVtkNX0/rgA/WtFa6UNmBpw9WfAjTj2JkoUXZlWlrS73j8THkYPGnJZiE5sfp/vEvhM4tgYUVSe7opW0GJVr0ZI2EzIbM+Ky0DpOpvgJkAs3NfnyTrhOLUKOOj5MxNCy6YQcY+ygO62fHHdsPKrL4fBddu38X0qU6N+8qJOfxO5YoKenVrUUmAOCaXOOZR2KSEWpFvN5lVDivw9JqBm+VjXw4DlY1V/lHWjmB75pZzQAcH6wZ0bXGF1qgk3iM5YvdvNtgPeZM316ID9bbJ2BR/T5Yixr7dlkfrLdPwKL6fbAWNfbtslcPVn5S5p2HHVfutXfpuedrjz+j+fLXWPI11KfOINit2qgbOrjafWx4xgXGP+jXSMFwNzNTgEbPhDttlYp5kOBrRqgA7mY5jL/DEi5GY0FsD4OlTZLVpOD4a9g/5OgRWcEsXuMSXNtrOQXbRXcsXaCZUXKokluELv8a1Y7QIvB4P/ZjCPl9cI/3dIIXDVZPLY55Ugd8sJ50mjeqxQfrRofxpFR8sJ50mjeqxQfrRofxpFQuGiz91KItM9raraqA0aDMM5L6nsbxck6346r3WM0SI6D2lFvaCplohiGB/qV9yWHnCjwZhQFbUyARNxw+VLeZTDwEE09BhR86MGOf6SFy2gKF90ufjBIheTIgMv7CL97vUQGCkLY6i5yPsbrojmVEz2ajER8AKypv0opfSE/0h+yzFkG/DFKuyyDankvYcNKf9tKcJZmHa21qsOCaiWGFf/GEWXRZeVlQ5a0a7jJYSO5ACaD69U4duNtg3ak3nsuJDvhgnWieU+0OzB6sq76UGd9DGGa7/oMeI45hPhjkp2nHnwqPjlCj+YYszA02ffNqHsquAKLob6qjXianVSZwAOz4eAH2Kq2sqFzBkIgZFlYkl+2Jzj20y33JpsBIAtY39dAXrHquzDr7jsXEaxukWvPZtvHCDK398Pveyrj1Elo4I1syn63fig87rhQwLgyzQFW3lw9WNQs3Pq4DPliPO9J7FOSDdY9zeFwWPliPO9J7FOSDdY9zeFwWPlhLj/TEY9XSvNaLDw9WZ6s6YcMFGs/dhlm9IDiblooDQVxTQdgCj+twvUJP8BEmm7Ul+8KKA/bz4lgh1NiOvyA9E61MJtSkxWCxSk52wKAozYIu4XnitAeS1auMk988cjhkRR4ctO2UYDCAbuC1G3HwRha6WiBxE4F4CYi9VZfWMyzDdyxD52ozNaArsD6ILtoFINSBqz0QFyQzM8SvDtbMHrjWgg74YC1oqkv++eOD5VOwpAM+WEva6qI+WD4DSzqwdrDoWUfnHl07AE3psBh62kwWWnSoZ0gvqxeXlRurKKhkyYAFrg25de7yR5jWRXHl13Vg7R3rde30gtEBHyx0wq9TO+CDNbWdLoYO+GChE36d2gEfrKntdDF0wAcLnfDr1A74YE1tp4uhAz5Y6IRfp3bAB2tqO10MHfDBQif8OrUDPlhT2+li6IAPFjrh16kd8MGa2k4XQwd8sNAJv07tgA/W1Ha6GDrgg4VO+HVqB3ywprbTxdABHyx0wq9TO+CDNbWdLoYO+GChE36d2gEfrKntdDF0wAcLnfDr1A74YE1tp4uhAz5Y6IRfp3bAB2tqO10MHfDBQif8OrUDPlhT2+li6IAPFjrh16kd8MGa2k4XQwd8sNAJv07tgA/W1Ha6GDrgg4VO+HVqB3ywprbTxdABHyx0wq9TO+CDNbWdLoYO+GChE36d2gEfrKntdDF0wAcLnfDr1A74YE1tp4uhAz5Y6IRfp3bAB2tqO10MHfg//qjszt5z19kAAAAASUVORK5CYII=";

function buildHtml(members, total, id, placeholderNote, prices, membership) {
  const cell = "padding:8px 12px;border-bottom:1px solid #eadfd6;";
  const rows = members
    .map(
      (m) =>
        "<tr><td style='" +
        cell +
        "'>" +
        escapeHtml(m.name) +
        "</td>" +
        "<td style='" +
        cell +
        "'>" +
        escapeHtml(LABELS[m.group]) +
        "</td>" +
        "<td style='" +
        cell +
        "'>" +
        escapeHtml(m.meal) +
        "</td>" +
        "<td style='" +
        cell +
        "text-align:right;'>" +
        (membership === "non-member" ? "$" + prices[m.group] : "included") +
        "</td></tr>",
    )
    .join("");
  return (
    "<div style='font-family:Arial,Helvetica,sans-serif;color:#2b211c;max-width:560px;margin:0 auto;'>" +
    "<h2 style='margin:0 0 4px;color:#9c2f1f;'>Thanks for your RSVP!</h2>" +
    "<p style='margin:0 0 16px;'>Please make the payment to confirm your registration for <strong>" +
    escapeHtml(EVENT) +
    "</strong>.</p>" +
    "<p style='margin:0 0 16px;font-size:14px;'>Membership: <strong>" +
    escapeHtml(MEMBERSHIP_LABELS[membership]) +
    "</strong></p>" +
    "<table style='width:100%;border-collapse:collapse;font-size:14px;'>" +
    "<tr style='background:#f7efe7;text-align:left;'><th style='padding:8px 12px;'>Name</th>" +
    "<th style='padding:8px 12px;'>Age group</th><th style='padding:8px 12px;'>Meal</th>" +
    "<th style='padding:8px 12px;text-align:right;'>Price</th></tr>" +
    rows +
    "<tr><td colspan='3' style='padding:10px 12px;font-weight:bold;'>Total to pay</td>" +
    "<td style='padding:10px 12px;font-weight:bold;text-align:right;font-size:18px;'>$" +
    total +
    "</td></tr>" +
    "</table>" +
    "<p style='margin:6px 0 20px;font-size:13px;color:#6b5d54;'>Reference: " +
    id +
    "</p>" +
    "<div style='background:#fbf6f0;border:1px solid #eadfd6;border-radius:12px;padding:20px;text-align:center;'>" +
    "<p style='margin:0 0 12px;font-weight:bold;font-size:16px;'>Pay by Zelle</p>" +
    "<img src='cid:zelleqr' width='220' height='220' alt='Zelle payment QR code' style='display:block;margin:0 auto;'>" +
    "<p style='margin:12px 0 4px;font-size:14px;'>Or send to this Zelle email:</p>" +
    "<p style='margin:0;font-size:16px;font-weight:bold;'>" +
    escapeHtml(ZELLE_EMAIL) +
    "</p>" +
    "<p style='margin:12px 0 0;font-size:13px;color:#6b5d54;'>Put your family name in the memo.</p>" +
    (placeholderNote
      ? "<p style='margin:12px 0 0;font-size:13px;font-weight:bold;color:#9c2f1f;'>" +
        escapeHtml(placeholderNote) +
        "</p>"
      : "") +
    "</div></div>"
  );
}

function escapeHtml(t) {
  return String(t)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function setup() {
  const ss = SpreadsheetApp.create(EVENT + " Registrations");
  ss.getSheets()[0]
    .setName("Members")
    .appendRow([
      "Submitted",
      "Family ID",
      "Contact",
      "Email",
      "Phone",
      "Member",
      "Group",
      "Meal",
      "Allergies",
      "Membership",
    ]);
  ss.insertSheet("Families").appendRow([
    "Submitted",
    "Family ID",
    "Contact",
    "Email",
    "Phone",
    "People",
    "Veg",
    "Non-veg",
    "Total ($)",
    "Paid?",
    "Membership",
  ]);
  PropertiesService.getScriptProperties().setProperty("SHEET_ID", ss.getId());
  Logger.log("Sheet: " + ss.getUrl());
}

// Stops typed text being run as a spreadsheet formula.
function safe(v) {
  v = String(v)
    .replace(/[\r\n]+/g, " ")
    .trim();
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function validate(p) {
  if (!p || typeof p !== "object") throw new Error("bad request");
  const contact = String(p.contact || "").trim();
  const email = String(p.email || "").trim();
  const phone = String(p.phone || "").trim();
  if (!contact || contact.length > 100) throw new Error("contact");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) throw new Error("email");
  if (!phone || phone.length > 30) throw new Error("phone");
  if (!Array.isArray(p.members) || p.members.length < 1 || p.members.length > MAX_MEMBERS)
    throw new Error("members");
  const members = p.members.map((m) => {
    const name = String(m.name || "").trim();
    if (!name || name.length > 80) throw new Error("member");
    if (GROUPS.indexOf(m.group) === -1) throw new Error("group");
    if (m.meal !== "veg" && m.meal !== "non-veg") throw new Error("meal");
    return { name, group: m.group, meal: m.meal };
  });
  // A form page cached from before memberships existed sends none: non-member.
  const membership = p.membership === undefined ? "non-member" : String(p.membership);
  if (MEMBERSHIPS.indexOf(membership) === -1) throw new Error("membership");
  if (membership === "member-single" && members.length !== 1) throw new Error("single");
  return {
    contact,
    email,
    phone,
    allergies: String(p.allergies || "").slice(0, 400),
    members,
    membership,
  };
}

function totalOf(members, membership, prices) {
  if (membership === "member-family") return prices.memberFamily;
  if (membership === "member-single") return prices.memberSingle;
  return members.reduce((sum, m) => sum + prices[m.group], 0);
}

// Reads the published prices, cached for 5 minutes so a busy signup day does
// not fetch the site on every submission. Returns null if they cannot be read
// or are not whole, sane numbers. The caller then refuses the registration:
// guessing a price, or treating a missing one as free, would mis-bill a family.
function loadPrices() {
  const cache = CacheService.getScriptCache();
  let raw = cache.get("prices");
  if (!raw) {
    try {
      const res = UrlFetchApp.fetch(PRICES_URL, { muteHttpExceptions: true });
      if (res.getResponseCode() !== 200) return null;
      raw = res.getContentText();
    } catch (err) {
      return null;
    }
  }
  let prices;
  try {
    prices = JSON.parse(raw);
  } catch (err) {
    return null;
  }
  const ok = PRICE_KEYS.every(
    (g) => typeof prices[g] === "number" && isFinite(prices[g]) && prices[g] >= 0,
  );
  if (!ok) return null;
  cache.put("prices", raw, 300);
  return prices;
}

function doPost(e) {
  const prices = loadPrices();
  if (!prices) return reply("prices unavailable");
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = validate(JSON.parse(e.postData.contents));

    // One email per address per minute, so the form cannot be used to spam someone.
    const cache = CacheService.getScriptCache();
    const key = "sent:" + p.email.toLowerCase();
    if (cache.get(key)) return reply("slow down");
    cache.put(key, "1", 60);

    const total = totalOf(p.members, p.membership, prices);
    const id = Utilities.getUuid().slice(0, 8);
    const now = new Date();
    const veg = p.members.filter((m) => m.meal === "veg").length;
    const ss = SpreadsheetApp.openById(
      PropertiesService.getScriptProperties().getProperty("SHEET_ID"),
    );
    const members = ss.getSheetByName("Members");
    p.members.forEach((m) =>
      members.appendRow([
        now,
        id,
        safe(p.contact),
        safe(p.email),
        safe(p.phone),
        safe(m.name),
        m.group,
        m.meal,
        safe(p.allergies),
        p.membership,
      ]),
    );
    ss.getSheetByName("Families").appendRow([
      now,
      id,
      safe(p.contact),
      safe(p.email),
      safe(p.phone),
      p.members.length,
      veg,
      p.members.length - veg,
      total,
      "",
      p.membership,
    ]);

    const placeholderNote = QR_IS_PLACEHOLDER
      ? "This QR code is a placeholder for testing. Do not use it to pay."
      : "";
    const textBody = [
      "Thanks for your RSVP for " + EVENT + "!",
      "Please make the payment to confirm your registration.",
      "Membership: " + MEMBERSHIP_LABELS[p.membership],
      "",
      ...p.members.map(
        (m) =>
          "  " +
          m.name +
          " (" +
          LABELS[m.group] +
          ", " +
          m.meal +
          "): " +
          (p.membership === "non-member" ? "$" + prices[m.group] : "included"),
      ),
      "",
      "Total to pay: $" + total,
      "Reference: " + id,
      "",
      "To pay by Zelle, send to " +
        ZELLE_EMAIL +
        " (or scan the attached QR code) and put your family name in the memo.",
      placeholderNote,
    ].join("\n");
    const htmlBody = buildHtml(p.members, total, id, placeholderNote, prices, p.membership);
    MailApp.sendEmail({
      to: p.email,
      replyTo: ORG_EMAIL,
      name: "Oikotaan",
      // The reference makes every subject unique. Gmail folds emails with the
      // same subject into one conversation and hides repeated blocks, which
      // hid the Zelle QR from anyone who registered more than once.
      subject: EVENT + ": your family total is $" + total + " (ref " + id + ")",
      body: textBody,
      htmlBody: htmlBody,
      inlineImages: {
        zelleqr: Utilities.newBlob(
          Utilities.base64Decode(QR_PNG_BASE64),
          "image/png",
          "zelle-qr.png",
        ),
      },
    });
    return reply("ok");
  } catch (err) {
    return reply("error");
  } finally {
    lock.releaseLock();
  }
}

function reply(s) {
  return ContentService.createTextOutput(s);
}
