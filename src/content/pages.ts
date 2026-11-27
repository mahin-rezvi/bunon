/**
 * Static editorial and policy content (bilingual). Policies describe how this
 * application actually behaves; replace the demo business details before launch.
 * Format: blank-line paragraphs, "## " sub-headings.
 */
type Page = { titleEn: string; titleBn: string; bodyEn: string; bodyBn: string };

export const POLICIES: Record<string, Page> = {
  delivery: {
    titleEn: "Delivery",
    titleBn: "ডেলিভারি",
    bodyEn: `We deliver to all 64 districts of Bangladesh. Your delivery fee and estimated delivery time are calculated from your district and shown at checkout before you place the order.

## Delivery zones
The current zones, fees and timeframes are listed below. Times are counted in working days from order confirmation.

## Unpaid online orders
If you choose online payment, your sarees are reserved for 30 minutes while you pay. If payment isn't completed, the reservation is released and the order is cancelled automatically.`,
    bodyBn: `আমরা বাংলাদেশের ৬৪ জেলাতেই ডেলিভারি দিই। আপনার জেলা অনুযায়ী ডেলিভারি চার্জ ও আনুমানিক সময় অর্ডারের আগেই চেকআউটে দেখানো হয়।

## ডেলিভারি জোন
বর্তমান জোন, চার্জ ও সময় নিচে দেওয়া হলো। অর্ডার নিশ্চিত হওয়ার পর থেকে কর্মদিবস হিসেবে গণনা করা হয়।

## পেমেন্ট না হওয়া অনলাইন অর্ডার
অনলাইন পেমেন্ট বেছে নিলে পেমেন্টের জন্য আপনার শাড়ি ৩০ মিনিট সংরক্ষিত থাকে। এর মধ্যে পেমেন্ট না হলে সংরক্ষণ উঠে যায় এবং অর্ডারটি স্বয়ংক্রিয়ভাবে বাতিল হয়।`,
  },
  returns: {
    titleEn: "Returns & exchanges",
    titleBn: "রিটার্ন ও এক্সচেঞ্জ",
    bodyEn: `## 3-day window
If your saree arrives damaged, defective, or significantly different in colour from the photos, request a return or exchange from your order page within 3 days of delivery.

## How it works
Open your order (from your account or the link in your confirmation), choose "Request a return or exchange", and tell us what happened. Our team reviews every request and contacts you to arrange pickup.

## Handwoven variation
Small irregularities are a natural part of handloom weaving and are not defects. Screen colours also vary; this is why we describe colour carefully and accept returns for significant colour mismatch.

## Refunds
Refunds for online payments go back to the original payment method after the returned item is received and checked. Cash-on-delivery refunds are made by mobile wallet or bank transfer.`,
    bodyBn: `## ৩ দিনের সময়সীমা
শাড়ি ক্ষতিগ্রস্ত, ত্রুটিপূর্ণ বা ছবির চেয়ে রঙে উল্লেখযোগ্যভাবে আলাদা হলে ডেলিভারির ৩ দিনের মধ্যে অর্ডার পেজ থেকে রিটার্ন বা এক্সচেঞ্জের অনুরোধ করুন।

## যেভাবে করবেন
আপনার অর্ডার খুলুন (অ্যাকাউন্ট বা নিশ্চিতকরণের লিংক থেকে), "রিটার্ন বা এক্সচেঞ্জের অনুরোধ" বেছে নিয়ে কারণ লিখুন। আমাদের টিম প্রতিটি অনুরোধ দেখে পিকআপের ব্যবস্থা করতে যোগাযোগ করবে।

## হাতে বোনার স্বাভাবিক ভিন্নতা
সামান্য অসমতা তাঁতের বুননেরই স্বাভাবিক অংশ, এটি ত্রুটি নয়। স্ক্রিনভেদে রংও আলাদা দেখায়; তাই আমরা যত্ন করে রঙের বর্ণনা দিই এবং বড় অমিলে রিটার্ন গ্রহণ করি।

## টাকা ফেরত
অনলাইন পেমেন্টের টাকা ফেরত পণ্য হাতে পেয়ে যাচাইয়ের পর মূল মাধ্যমে পাঠানো হয়। ক্যাশ অন ডেলিভারির টাকা মোবাইল ওয়ালেট বা ব্যাংকে ফেরত দেওয়া হয়।`,
  },
  payments: {
    titleEn: "Payments",
    titleBn: "পেমেন্ট",
    bodyEn: `## Cash on delivery
Available everywhere we deliver. Pay the courier in cash when your order arrives.

## Online payment
Cards, bKash, Nagad and other methods are processed on the secure page of our licensed payment gateway (SSLCommerz). We never see or store your card or wallet PIN.

## How we confirm payments
An order is marked paid only after our server verifies the transaction directly with the payment gateway — never just because your browser returned to our site. If something goes wrong mid-payment, your order page lets you retry or switch to cash on delivery.`,
    bodyBn: `## ক্যাশ অন ডেলিভারি
আমরা যেখানে ডেলিভারি দিই, সব জায়গায়ই আছে। অর্ডার হাতে পেয়ে কুরিয়ারকে নগদে পরিশোধ করুন।

## অনলাইন পেমেন্ট
কার্ড, বিকাশ, নগদ ও অন্যান্য মাধ্যম আমাদের লাইসেন্সপ্রাপ্ত পেমেন্ট গেটওয়ের (SSLCommerz) নিরাপদ পেজে প্রক্রিয়া হয়। আপনার কার্ড বা ওয়ালেট পিন আমরা কখনো দেখি না বা সংরক্ষণ করি না।

## পেমেন্ট যেভাবে নিশ্চিত করি
গেটওয়ের সঙ্গে আমাদের সার্ভার সরাসরি লেনদেন যাচাই করার পরই অর্ডার পরিশোধিত হিসেবে চিহ্নিত হয় — শুধু ব্রাউজার ফিরে আসার কারণে নয়। পেমেন্টের মাঝে সমস্যা হলে অর্ডার পেজ থেকে আবার চেষ্টা বা ক্যাশ অন ডেলিভারিতে বদলাতে পারবেন।`,
  },
  privacy: {
    titleEn: "Privacy",
    titleBn: "গোপনীয়তা",
    bodyEn: `We collect only what we need to deliver your order: your name, phone number, delivery address and, optionally, your email.

## What we don't do
We don't sell your data, and we don't use third-party advertising trackers. Store analytics are first-party and aggregate (for example, how many checkouts are started and completed).

## Marketing
We only email you about collections and offers if you opt in, and you can turn this off at any time in your account.

## Security
Passwords are stored as salted, memory-hard hashes. Payment details are handled by the payment gateway, not by us.`,
    bodyBn: `অর্ডার পৌঁছে দিতে যা প্রয়োজন শুধু তা-ই সংগ্রহ করি: নাম, ফোন নম্বর, ডেলিভারি ঠিকানা এবং ঐচ্ছিকভাবে ইমেইল।

## যা আমরা করি না
আমরা আপনার তথ্য বিক্রি করি না এবং কোনো থার্ড-পার্টি বিজ্ঞাপন ট্র্যাকার ব্যবহার করি না। স্টোরের পরিসংখ্যান নিজস্ব ও সামগ্রিক (যেমন কতগুলো চেকআউট শুরু ও সম্পন্ন হলো)।

## মার্কেটিং
আপনি সম্মতি দিলে তবেই নতুন কালেকশন ও অফারের ইমেইল পাঠাই; অ্যাকাউন্ট থেকে যেকোনো সময় বন্ধ করতে পারেন।

## নিরাপত্তা
পাসওয়ার্ড সল্ট-যুক্ত, মেমরি-হার্ড হ্যাশ হিসেবে সংরক্ষিত। পেমেন্টের তথ্য পেমেন্ট গেটওয়ে সামলায়, আমরা নই।`,
  },
  terms: {
    titleEn: "Terms",
    titleBn: "শর্তাবলি",
    bodyEn: `This is a demonstration store. Products, prices and imagery are sample content and orders placed here are not fulfilled.

## Orders
An order is confirmed when you receive an order number. Prices and availability are verified at the moment you place your order.

## Pricing
All prices are in Bangladeshi Taka (৳). The delivery fee is shown separately at checkout before you pay.`,
    bodyBn: `এটি একটি ডেমো স্টোর। পণ্য, দাম ও ছবি নমুনা হিসেবে দেওয়া, এখানে করা অর্ডার সরবরাহ করা হয় না।

## অর্ডার
অর্ডার নম্বর পেলে অর্ডার নিশ্চিত হয়। অর্ডার করার মুহূর্তে দাম ও প্রাপ্যতা যাচাই করা হয়।

## মূল্য
সব দাম বাংলাদেশি টাকায় (৳)। ডেলিভারি চার্জ পেমেন্টের আগেই চেকআউটে আলাদাভাবে দেখানো হয়।`,
  },
};

export const OUR_STORY: Page = {
  titleEn: "Our story",
  titleBn: "আমাদের গল্প",
  bodyEn: `This is a demonstration brand, built to show what buying a handloom saree online could feel like: unhurried, well-informed and easy.

## Why we built it this way
Saree shoppers told the same story again and again: they couldn't tell the fabric from the photo, didn't know whether a blouse piece was included, and found out about delivery charges only at the end. So every product here shows its fabric, weave, length, blouse piece and care instructions, and every delivery fee is shown before you pay.

## Honest by design
We only show an origin or artisan claim when it has been verified. Reviews come only from customers with a delivered order and are moderated before they appear. We would rather show an empty space than an invented testimonial.

## Made for Bangladesh
Bangla and English throughout, cash on delivery in all 64 districts, mobile wallets and cards online, and pages light enough to load quickly on a budget phone and a busy mobile network.`,
  bodyBn: `এটি একটি ডেমো ব্র্যান্ড — অনলাইনে তাঁতের শাড়ি কেনা কেমন হতে পারে তা দেখানোর জন্য তৈরি: ধীরস্থির, তথ্যসমৃদ্ধ আর সহজ।

## কেন এভাবে বানানো
শাড়ি ক্রেতারা বারবার একই কথা বলেছেন: ছবি দেখে কাপড় বোঝা যায় না, ব্লাউজ পিস আছে কি না জানা যায় না, আর ডেলিভারি চার্জ জানা যায় একদম শেষে। তাই এখানে প্রতিটি পণ্যে কাপড়, বুনন, দৈর্ঘ্য, ব্লাউজ পিস ও যত্নের নিয়ম দেখানো হয়, আর পেমেন্টের আগেই দেখানো হয় ডেলিভারি চার্জ।

## স্বচ্ছতাই নীতি
উৎস বা কারিগরের দাবি যাচাই হলে তবেই দেখাই। রিভিউ আসে শুধু ডেলিভারি পাওয়া ক্রেতাদের কাছ থেকে, প্রকাশের আগে যাচাই করা হয়। বানানো প্রশংসার চেয়ে খালি জায়গাই আমাদের কাছে ভালো।

## বাংলাদেশের জন্য তৈরি
পুরোটা বাংলা ও ইংরেজিতে, ৬৪ জেলায় ক্যাশ অন ডেলিভারি, অনলাইনে মোবাইল ওয়ালেট ও কার্ড, আর কম দামের ফোন ও ব্যস্ত মোবাইল নেটওয়ার্কেও দ্রুত লোড হওয়ার মতো হালকা পেজ।`,
};

export const GLOSSARY: Array<{ termEn: string; termBn: string; en: string; bn: string }> = [
  { termEn: "Haat (হাত)", termBn: "হাত", en: "A traditional length unit, about 45.7 cm (18 inches). A standard saree is about 12 haat, roughly 5.5 metres.", bn: "দৈর্ঘ্যের প্রচলিত একক, প্রায় ৪৫.৭ সেমি (১৮ ইঞ্চি)। সাধারণ শাড়ি প্রায় ১২ হাত, অর্থাৎ ৫.৫ মিটারের মতো।" },
  { termEn: "Anchal / pallu (আঁচল)", termBn: "আঁচল", en: "The decorated end of the saree that falls over the shoulder. It usually carries the richest weaving.", bn: "শাড়ির নকশাদার প্রান্ত, যা কাঁধের ওপর দিয়ে পড়ে। সাধারণত সবচেয়ে সমৃদ্ধ বুনন এখানেই থাকে।" },
  { termEn: "Paar (পাড়)", termBn: "পাড়", en: "The border running along the length of the saree. In handloom sarees it is woven in, not stitched on.", bn: "শাড়ির দৈর্ঘ্য বরাবর চলা কিনারা। তাঁতের শাড়িতে এটি বুননের মধ্যেই তৈরি, সেলাই করে বসানো নয়।" },
  { termEn: "Jomin (জমিন)", termBn: "জমিন", en: "The main body of the saree between the borders.", bn: "দুই পাড়ের মাঝের শাড়ির মূল অংশ।" },
  { termEn: "Buti (বুটি)", termBn: "বুটি", en: "Small repeated motifs scattered across the body.", bn: "জমিনজুড়ে ছড়ানো ছোট পুনরাবৃত্ত নকশা।" },
  { termEn: "Blouse piece", termBn: "ব্লাউজ পিস", en: "Extra fabric, attached or separate, for stitching a matching blouse. Each product page says whether one is included and how long it is.", bn: "মিলিয়ে ব্লাউজ বানানোর জন্য বাড়তি কাপড় (সংযুক্ত বা আলাদা)। প্রতিটি পণ্যের পেজে আছে কি না এবং দৈর্ঘ্য কত, তা লেখা থাকে।" },
  { termEn: "Half silk", termBn: "হাফ সিল্ক", en: "A blend with a silk warp and cotton weft: a soft sheen with the comfort of cotton.", bn: "সিল্কের টানা ও সুতির পোড়েনের মিশ্রণ: নরম উজ্জ্বলতা, সঙ্গে সুতির আরাম।" },
  { termEn: "Zari (জরি)", termBn: "জরি", en: "Metallic thread (gold- or silver-toned) used for borders and motifs.", bn: "পাড় ও নকশায় ব্যবহৃত ধাতব (সোনালি বা রুপালি) সুতো।" },
  { termEn: "Warp & weft", termBn: "টানা ও পোড়েন", en: "Warp threads run lengthwise on the loom; weft threads are woven across them.", bn: "তাঁতে লম্বালম্বি থাকে টানা সুতো; আড়াআড়ি বোনা হয় পোড়েন।" },
];
