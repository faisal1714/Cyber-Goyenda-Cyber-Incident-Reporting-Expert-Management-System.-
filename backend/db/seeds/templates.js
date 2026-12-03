/**
 * Seed data for incident templates.
 *
 *  baseline          the original 18 templates (inserted ONLY into an empty table)
 *  baselineExperts   the original 4 demo experts (inserted ONLY into an empty table)
 *  guidance          preliminary guidance for the existing templates, matched by `type`
 *                    and applied ONLY where that template has no guidance yet
 *  newTemplates      Bangladesh-specific scenarios, inserted when `type` is missing
 *  channelMap        template type -> reporting_channels.code, most important first
 *
 * Guidance is first-response triage advice, not legal advice. Law and contact
 * details change (Bangladesh's cyber law was replaced in 2025), so no statute
 * names or section numbers are hard-coded here.
 */

const SPEC = {
  general: 'General incident triage',
  network: 'DDoS / Network attacks',
  forensic: 'Unauthorized access / breach forensics',
  malware: 'Malware / Ransomware',
};

const baseline = [
  ['DDoS', 'High', 'website down,site down,slow,timeout,not loading', 'Distributed Denial of Service attack detected'],
  ['Phishing', 'Medium', 'fake login,email scam,otp,email link,suspicious mail', 'Phishing attack targeting user credentials'],
  ['Malware', 'High', 'virus,trojan,ransomware,file encrypted,unknown app', 'Malicious software detected'],
  ['Unauthorized Access', 'Critical', 'password reset,login attempt,unknown login,hacked', 'Unauthorized access detected'],
  ['SQL Injection', 'High', 'sql injection,error 500,db error,query failed', 'SQL Injection attack detected on web application'],
  ['Cross-Site Scripting', 'Medium', 'xss,suspicious script,alert popup', 'XSS attack detected on user inputs'],
  ['Brute Force', 'High', 'too many login attempts,password guess,lockout', 'Brute force login attempts detected'],
  ['Ransomware', 'Critical', 'file encrypted,ransom note,unlock key', 'Ransomware detected on user system'],
  ['Phishing SMS', 'Medium', 'sms scam,otp request,bank link', 'SMS-based phishing attack detected'],
  ['Malicious Email Attachment', 'High', 'attachment virus,email infected', 'Email attachment containing malware detected'],
  ['Online Fraud', 'High', 'online scam,fake shop,payment fraud,money lost,fake seller', 'Online purchase or payment fraud reported'],
  ['Identity Theft', 'Critical', 'identity theft,stolen identity,fake account in my name,nid misused', 'Personal identity information is being misused'],
  ['Cyber Harassment', 'Medium', 'harassment,cyberbullying,threatening messages,blackmail,abusive messages', 'Cyber harassment or threatening behaviour detected'],
  ['Social Media Hacking', 'High', 'facebook hacked,instagram hacked,account hijacked,cannot login social', 'Social media account takeover detected'],
  ['Mobile Banking Fraud', 'Critical', 'bkash,nagad,mobile banking,pin shared,unauthorized transaction', 'Mobile banking / wallet fraud detected'],
  ['Data Breach', 'Critical', 'data leak,data breach,leaked database,personal data exposed', 'Sensitive data exposure or breach detected'],
  ['Spyware', 'High', 'spyware,stalkerware,phone is being monitored,keylogger', 'Spyware or monitoring software detected'],
  ['Unknown', 'Unknown', '', 'User does not know the incident type'],
].map(([type, severity, keywords, description]) => ({ type, severity, keywords, description }));

const baselineExperts = [
  { name: 'Cyber Analyst', specialization: 'General incident triage', email: 'analyst@cybergoyenda.local' },
  { name: 'Network Security Expert', specialization: 'DDoS / Network attacks', email: 'network@cybergoyenda.local' },
  { name: 'Forensic Specialist', specialization: 'Unauthorized access / breach forensics', email: 'forensic@cybergoyenda.local' },
  { name: 'Malware Analyst', specialization: 'Malware / Ransomware', email: 'malware@cybergoyenda.local' },
];

const lines = (...items) => items.map((s, i) => `${i + 1}. ${s}`).join('\n');
const bullets = (...items) => items.map((s) => `- ${s}`).join('\n');

/* ---------------------------------------------------------------
 * Guidance for the 18 existing templates (keyed by type)
 * ------------------------------------------------------------- */
const guidance = {
  DDoS: {
    category: 'network',
    recommended_specialization: SPEC.network,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Confirm it is an attack and not a hosting or ISP outage: check your hosting provider status page and test from another network.',
      'Contact your hosting provider / ISP now and ask about traffic filtering or a scrubbing service.',
      'Do not pay anyone who demands money to stop the attack.',
      'Keep a log of when the slowdown started and what pages or services are affected.'
    ),
    evidence_checklist: bullets('Server / firewall / CDN traffic logs', 'Monitoring graphs showing the spike', 'Times the outage started and ended', 'Any extortion message received'),
  },
  Phishing: {
    category: 'phishing',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Do not click further links or open attachments in the message.',
      'If you already entered a password, change it now on the real site and on any account that reuses it, and turn on two-step verification.',
      'If you entered banking or wallet details, call your bank / wallet provider immediately.',
      'Report the message as phishing in your mail app, then delete it.'
    ),
    evidence_checklist: bullets('Screenshot of the email including sender address', 'The full link (do not open it)', 'Time you received and interacted with it'),
  },
  Malware: {
    category: 'malware',
    recommended_specialization: SPEC.malware,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Disconnect the device from Wi-Fi / mobile data to stop further damage.',
      'Do not log in to banking, wallet or email on that device until it is cleaned.',
      'Run a full scan with a reputable security tool, or take the device to a trusted technician.',
      'From a clean device, change the passwords for important accounts.'
    ),
    evidence_checklist: bullets('Name of the suspicious app or file', 'Screenshots of warnings or pop-ups', 'When and how it was installed or downloaded'),
  },
  'Unauthorized Access': {
    category: 'access',
    recommended_specialization: SPEC.forensic,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Change the password of the affected account from a device you trust, and sign out all other sessions.',
      'Turn on two-step verification and check recovery email / phone were not changed.',
      'Review recent logins, forwarding rules and connected apps and remove anything unfamiliar.',
      'Change passwords on any other account that shared the same password.'
    ),
    evidence_checklist: bullets('Login alerts or "new sign-in" emails', 'Screenshot of the login activity page', 'Unexpected password-reset emails', 'Time you first noticed it'),
  },
  'SQL Injection': {
    category: 'web-app',
    recommended_specialization: SPEC.forensic,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Preserve web server and database logs before anything is rotated or cleaned.',
      'Take the affected page or form offline or behind a maintenance page if data may be exposed.',
      'Rotate database credentials and application secrets.',
      'Have a developer or security expert review the vulnerable query; report to BGD e-GOV CIRT if this is an organisation system.'
    ),
    evidence_checklist: bullets('Web / database logs showing the suspicious requests', 'Error messages or screenshots', 'URL / parameter that was abused'),
  },
  'Cross-Site Scripting': {
    category: 'web-app',
    recommended_specialization: SPEC.forensic,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Remove or disable the content that contains the injected script.',
      'Ask affected users to log out and reset their passwords if sessions may have been stolen.',
      'Have a developer add output escaping and input validation to the affected field.'
    ),
    evidence_checklist: bullets('The page URL and the injected script text', 'Screenshots of the popup or behaviour', 'Server logs for the submission'),
  },
  'Brute Force': {
    category: 'access',
    recommended_specialization: SPEC.network,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Change the password of the targeted account to a long unique one and enable two-step verification.',
      'Block the attacking IP addresses or enable rate limiting / lockouts.',
      'Check whether any attempt succeeded by reviewing successful logins around the same time.'
    ),
    evidence_checklist: bullets('Authentication logs with repeated failures', 'Source IP addresses and timestamps', 'Any successful login from an unfamiliar location'),
  },
  Ransomware: {
    category: 'malware',
    recommended_specialization: SPEC.malware,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Disconnect the affected device from the network immediately; do not shut down if it is a server an expert needs to examine.',
      'Do not pay the ransom - payment does not guarantee recovery and funds further crime.',
      'Check whether you have offline or cloud backups that were not reachable from the infected device.',
      'Photograph the ransom note and contact an expert; organisations should also notify BGD e-GOV CIRT.'
    ),
    evidence_checklist: bullets('Photo of the ransom note and any wallet address', 'Names / extensions of encrypted files', 'Time the encryption was noticed', 'List of affected devices'),
  },
  'Phishing SMS': {
    category: 'phishing',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Do not tap the link or reply to the SMS, and never share an OTP or PIN.',
      'If you already shared details or paid, call your bank / wallet provider at once to block the account.',
      'Forward or report the SMS to your mobile operator and keep a screenshot.'
    ),
    evidence_checklist: bullets('Screenshot of the SMS with sender number and time', 'The link text (do not open it)', 'Any transaction alerts that followed'),
  },
  'Malicious Email Attachment': {
    category: 'malware',
    recommended_specialization: SPEC.malware,
    requires_expert: 0,
    preliminary_guidance: lines(
      'If you have not opened the attachment, do not open it - delete the email.',
      'If you opened it, disconnect from the network, run a full security scan and change passwords from a clean device.',
      'Warn colleagues who received the same email.'
    ),
    evidence_checklist: bullets('Email with full headers (sender address)', 'Attachment file name and type', 'Time it was opened'),
  },
  'Online Fraud': {
    category: 'financial',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Contact your bank or wallet provider immediately, report the payment as fraud and ask whether it can be held or reversed.',
      'Stop communicating about further payments with the seller; do not send "release" or "verification" fees.',
      'Save the seller page, chats, payment receipts and phone numbers before they delete them.',
      'File a complaint with the police cyber unit and, if unresolved, with Bangladesh Bank CIPC.'
    ),
    evidence_checklist: bullets('Seller page / profile link and screenshots', 'Chat history', 'Payment receipt / transaction ID', 'Phone numbers or wallet numbers used'),
  },
  'Identity Theft': {
    category: 'privacy',
    recommended_specialization: SPEC.forensic,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Secure your email and social accounts first (new passwords, two-step verification).',
      'Report fake accounts using the platform report tools and keep the links.',
      'If your NID or documents were misused for a SIM, loan or account, tell the operator or bank in writing and contact the police cyber unit.',
      'Avoid sharing more ID documents or photos of them in chats.'
    ),
    evidence_checklist: bullets('Links / screenshots of fake accounts', 'Notices of accounts or loans you did not open', 'Copies of what ID information may have been exposed'),
  },
  'Cyber Harassment': {
    category: 'harassment',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Do not reply to threats or pay anyone; keep every message.',
      'Take screenshots showing the sender name / number, date and time before blocking.',
      'Block and report the account on the platform, and tighten privacy settings.',
      'Tell someone you trust. Women and children can also contact Police Cyber Support for Women; call 999 if you feel in danger.'
    ),
    evidence_checklist: bullets('Screenshots with usernames, dates and times', 'Profile links of the harasser', 'Phone numbers used'),
  },
  'Social Media Hacking': {
    category: 'social-media',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Use the official recovery page for the platform from a device you trust.',
      'Once back in, change the password, remove unknown devices and enable two-step verification.',
      'Warn friends not to send money or click links from your account while it was compromised.',
      'If the hacker is demanding money or posting private material, stop engaging and report to the police cyber unit.'
    ),
    evidence_checklist: bullets('Login alert emails', 'Screenshots of posts / messages sent by the hacker', 'Date you lost access'),
  },
  'Mobile Banking Fraud': {
    category: 'financial',
    recommended_specialization: SPEC.general,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Call your wallet provider immediately (bKash helpline 16247, or the number in your official app) and ask them to block the account and flag the transaction.',
      'Change your PIN from the official app and never share a PIN or OTP, even with someone claiming to be customer care.',
      'Write down the fraudster number, transaction ID, amount and time; report to the police cyber unit.',
      'If the provider does not resolve it, escalate to Bangladesh Bank CIPC (16236).'
    ),
    evidence_checklist: bullets('Transaction ID and amount', 'Fraudster phone / wallet number', 'Call log screenshot', 'Provider complaint reference'),
  },
  'Data Breach': {
    category: 'privacy',
    recommended_specialization: SPEC.forensic,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Identify what data was exposed and close the source of the leak (misconfigured storage, shared link, compromised account).',
      'Reset passwords and keys that may have been exposed.',
      'Preserve logs; do not delete anything until an expert has reviewed it.',
      'Inform affected people and report organisation breaches to BGD e-GOV CIRT.'
    ),
    evidence_checklist: bullets('Where the leak was found (link / screenshot)', 'Type and amount of data exposed', 'Access logs for the affected system'),
  },
  Spyware: {
    category: 'malware',
    recommended_specialization: SPEC.malware,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Use a different, trusted device to change passwords for email, social and banking accounts.',
      'Check the phone for unknown apps or admin permissions; a factory reset after backing up important files is the safest cleanup.',
      'If you fear someone close to you installed it, consider your safety before acting - they may notice changes. Contact police cyber support if you are in danger.'
    ),
    evidence_checklist: bullets('List / screenshots of unknown apps', 'Unusual battery or data usage', 'Who had physical access to the device'),
  },
  Unknown: {
    category: 'other',
    recommended_specialization: SPEC.general,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Write down what you saw, when it started and which accounts or devices are involved.',
      'Do not delete messages, files or logs yet.',
      'If money or accounts are at risk, contact your bank or provider now, then request expert help here.'
    ),
    evidence_checklist: bullets('Screenshots of anything unusual', 'Timeline of events'),
  },
};

/* ---------------------------------------------------------------
 * Bangladesh-specific scenarios (new templates)
 * ------------------------------------------------------------- */
const newTemplates = [
  {
    type: 'Sextortion / Intimate Image Abuse',
    severity: 'Critical',
    keywords: 'sextortion,nude photo,nude video,intimate photo,intimate video,private photo,private video,leaked video,leak my photos,morphed photo,deepfake,fake nude,revenge porn',
    description: 'Someone is threatening to share, or has shared, private or manipulated intimate images or videos',
    category: 'harassment',
    recommended_specialization: SPEC.general,
    requires_expert: 1,
    preliminary_guidance: lines(
      'You are not at fault. Do not pay and do not send more photos or videos - payment usually leads to more demands.',
      'Do not delete the conversation. Screenshot the threats, the profile and the phone number before blocking.',
      'Report the account and the content on the platform; use StopNCII.org to help block intimate images from being re-shared.',
      'Contact Police Cyber Support for Women (01320000888) or 999 if you feel unsafe. You can ask for help without visiting a police station first.',
      'Talk to someone you trust; you do not have to handle this alone.'
    ),
    evidence_checklist: bullets('Screenshots of threats and demands', 'Profile link and username of the offender', 'Phone / wallet numbers they asked you to pay', 'Links where content was posted'),
  },
  {
    type: 'Fake Profile / Impersonation',
    severity: 'High',
    keywords: 'fake profile,fake page,fake id,impersonating me,impersonation,using my photo,using my name,cloned account',
    description: 'A fake account or page is pretending to be the user, a family member or a business',
    category: 'social-media',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Collect the profile link and screenshots, then report it with the platform impersonation / fake account option.',
      'Tell friends and followers through your real account not to trust or send money to the fake one.',
      'Tighten privacy settings so photos and friend lists are not public.',
      'If it is used for fraud, blackmail or sexual content, report to the police cyber unit (women and children: Police Cyber Support for Women).'
    ),
    evidence_checklist: bullets('Link to the fake profile or page', 'Screenshots of its posts or messages', 'Names of people it contacted'),
  },
  {
    type: 'Fake Job / Overseas Job Scam',
    severity: 'High',
    keywords: 'fake job,job scam,job offer scam,visa scam,overseas job,abroad job,registration fee for job,recruitment fraud,work visa fraud',
    description: 'Fraudulent job or overseas employment offer demanding fees or personal documents',
    category: 'financial',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Stop paying. Genuine employers do not ask for advance "registration", "medical" or "visa" fees to personal wallets.',
      'If you paid, tell your bank or wallet provider immediately and save the receipt.',
      'Do not send more copies of passport, NID or certificates; if you already did, watch for misuse.',
      'Report to the police cyber unit; for overseas recruitment also verify the agency through official government channels before dealing with it.'
    ),
    evidence_checklist: bullets('Job advertisement / page link', 'Chats and voice messages', 'Payment receipts and recipient numbers', 'Documents you shared'),
  },
  {
    type: 'F-commerce Fraud',
    severity: 'High',
    keywords: 'f-commerce,facebook page seller,advance payment,delivery not received,product not delivered,cash on delivery scam,fake delivery,paid but no product,wrong product received',
    description: 'Facebook / social-commerce seller took advance payment and did not deliver, or delivered a fake or wrong product',
    category: 'financial',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Screenshot the page, product posts, chat and order details now - scam pages are often deleted quickly.',
      'Report the payment to your bank or wallet provider and ask for a complaint reference.',
      'Report the page to the platform and warn others in the groups where it advertised.',
      'File a complaint with the police cyber unit and, if the provider does not help, with Bangladesh Bank CIPC (16236).',
      'Next time, prefer cash on delivery with a parcel-opening check, or well-known sellers with a track record.'
    ),
    evidence_checklist: bullets('Page link and screenshots', 'Order chat / call log', 'Payment receipt and transaction ID', 'Courier tracking details'),
  },
  {
    type: 'Fake Call / Vishing Fraud',
    severity: 'High',
    keywords: 'fake call,vishing,caller asked,asked for otp,asked for my pin,pretended to be bank,customer care call,called from bank,fake officer,wrong number refund,refund call',
    description: 'Caller impersonating a bank, wallet provider, operator or officer to obtain OTP, PIN or money',
    category: 'financial',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Hang up. Banks and wallet providers never ask for your PIN or OTP over a call.',
      'If you shared anything, call the official number (card back / official app) immediately and have the account blocked.',
      'Note the number that called, time and what they said; report the number to your mobile operator and BTRC.',
      'Do not install apps or follow links the caller sends.'
    ),
    evidence_checklist: bullets('Call log screenshot with number and time', 'Any SMS or link sent during the call', 'Transaction alerts that followed'),
  },
  {
    type: 'Card / Internet Banking Fraud',
    severity: 'Critical',
    keywords: 'credit card fraud,debit card fraud,card cloned,card skimming,atm skimming,card details stolen,unauthorized card transaction,internet banking hacked,unauthorized card',
    description: 'Unauthorized card or internet-banking transactions, or suspected card cloning',
    category: 'financial',
    recommended_specialization: SPEC.forensic,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Call your bank now to block the card and disable internet banking; ask for a written complaint reference.',
      'Dispute each unauthorized transaction with the bank as soon as possible - time limits may apply.',
      'Change internet-banking passwords from a clean device and check for unfamiliar linked devices or numbers.',
      'If the bank does not resolve it, escalate to Bangladesh Bank CIPC (16236) and report to the police cyber unit.'
    ),
    evidence_checklist: bullets('SMS / e-mail transaction alerts', 'Statement lines for the disputed charges', 'Where the card was last used', 'Bank complaint reference'),
  },
  {
    type: 'Investment / Ponzi Scam',
    severity: 'High',
    keywords: 'investment scam,ponzi,mlm scam,double your money,high return,guaranteed profit,crypto scam,forex scam,fake trading,fake investment app',
    description: 'Scheme promising guaranteed or unusually high returns, including fake crypto, forex and trading apps',
    category: 'financial',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Stop sending money, including "tax", "unlock" or "withdrawal" fees that scammers ask for before releasing profit.',
      'Record every payment: date, amount, account or wallet number and what was promised.',
      'Report to your bank or wallet provider, then to the police cyber unit (CID Cyber Police Centre).',
      'Do not recruit friends or relatives into the scheme, and do not rely on screenshots of other people\'s "profits".'
    ),
    evidence_checklist: bullets('Scheme name, app, website or page links', 'Payment receipts and recipient accounts', 'Chats, voice notes and promotional material', 'Names of agents who recruited you'),
  },
  {
    type: 'Fake Prize / Lottery Scam',
    severity: 'Medium',
    keywords: 'lottery,prize won,lucky draw,gift offer,claim your prize,free gift link,cashback offer,won a prize',
    description: 'Message claiming the user won a prize, gift or cashback and asking for fees, OTP or personal details',
    category: 'phishing',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Do not pay any "processing fee" or share OTP, PIN or card details - real prizes do not require them.',
      'Do not tap the link; screenshot the message and report the number to your mobile operator.',
      'If you paid or shared details, contact your bank or wallet provider right away.'
    ),
    evidence_checklist: bullets('Screenshot of the message and sender', 'Link text (do not open)', 'Any payment made'),
  },
  {
    type: 'Fake Government Service / NID Scam',
    severity: 'High',
    keywords: 'fake government website,fake nid,nid server copy,fake passport site,fake birth certificate,fake tax,fake ministry',
    description: 'Fake government websites or agents offering NID, passport, certificate or tax services, or trading NID data',
    category: 'privacy',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Use only official government portals typed directly into your browser; fake sites copy the look of real ones.',
      'Do not send NID, passport or fingerprint data to agents or unofficial pages.',
      'If you already shared documents or paid, save receipts, and watch for SIMs, loans or accounts opened in your name.',
      'Report the website or agent to the police cyber unit and to BGD e-GOV CIRT.'
    ),
    evidence_checklist: bullets('Website address and screenshots', 'Payment receipts', 'Documents or data you submitted'),
  },
  {
    type: 'SIM Swap / Unauthorized SIM',
    severity: 'High',
    keywords: 'sim swap,sim cloned,sim blocked suddenly,sim registered in my name,unknown sim,lost network suddenly,number ported,duplicate sim',
    description: 'SIM replaced, cloned or registered without consent, often used to take over wallets and accounts',
    category: 'access',
    recommended_specialization: SPEC.forensic,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Contact your mobile operator immediately to block the SIM or confirm what was changed, and request a written record.',
      'Call your bank and wallet providers (bKash 16247, or the number in your official app) and ask them to secure your accounts.',
      'Change passwords for email and social accounts that use this number for recovery.',
      'If a SIM was registered with your NID without your knowledge, report it to the operator and BTRC and to the police cyber unit.'
    ),
    evidence_checklist: bullets('Date and time service stopped', 'Operator complaint reference', 'Unrecognised transactions or login alerts'),
  },
  {
    type: 'Digital Loan App Harassment',
    severity: 'High',
    keywords: 'loan app,instant loan app,loan recovery threat,contacts leaked by app,app accessed my contacts',
    description: 'Loan app misusing contacts or photos, or using threats and shaming to demand repayment',
    category: 'harassment',
    recommended_specialization: SPEC.malware,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Uninstall the app and revoke its contacts, photos and storage permissions in phone settings.',
      'Do not pay further amounts under threat; screenshot every message and call log.',
      'Warn close contacts that messages from the app about you should be ignored.',
      'Report threats and misuse of personal data to the police cyber unit (Police Cyber Support for Women if you are a woman or child).'
    ),
    evidence_checklist: bullets('App name and store link', 'Threatening messages and call logs', 'Loan agreement / repayment receipts'),
  },
  {
    type: 'Malicious Mobile App (Fake APK)',
    severity: 'High',
    keywords: 'fake app,apk file,fake bkash app,fake nagad app,modded app,installed apk,update app link',
    description: 'Fake or tampered mobile app, often shared by link or chat, that steals credentials or wallet access',
    category: 'malware',
    recommended_specialization: SPEC.malware,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Uninstall the app and turn on airplane mode until you have checked your accounts from another device.',
      'Call your bank or wallet provider (bKash 16247, or the official app number) and secure the account; change your PIN.',
      'Install apps only from official stores and the provider official website; do not install files sent in chats.',
      'Keep the file name and link to report the source to BGD e-GOV CIRT.'
    ),
    evidence_checklist: bullets('App name, file name and where it came from', 'Screenshots of permissions it asked for', 'Transactions or alerts after installation'),
  },
  {
    type: 'Business Email Compromise',
    severity: 'High',
    keywords: 'business email compromise,fake invoice,changed bank details,ceo fraud,vendor payment fraud,payment sent to wrong account',
    description: 'Attacker impersonates a supplier or executive by email to redirect a payment',
    category: 'financial',
    recommended_specialization: SPEC.forensic,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Call your bank right away to ask them to recall or hold the payment - speed matters.',
      'Confirm the real instructions with the supplier using a phone number you already had, not one in the email.',
      'Secure the mailboxes involved: new passwords, two-step verification, and check for forwarding rules.',
      'Preserve the original emails with headers and report to the police cyber unit and BGD e-GOV CIRT.'
    ),
    evidence_checklist: bullets('Original emails with full headers', 'Payment instructions and proof of payment', 'Mailbox login and rule logs'),
  },
  {
    type: 'Website Defacement',
    severity: 'High',
    keywords: 'website defaced,defacement,hacked website,site hacked,homepage changed,hacker message on site',
    description: 'Website content replaced or altered by an attacker',
    category: 'web-app',
    recommended_specialization: SPEC.forensic,
    requires_expert: 1,
    preliminary_guidance: lines(
      'Take a screenshot of the defaced page, then put the site in maintenance mode.',
      'Contact your hosting provider and preserve server and access logs; do not wipe the server yet.',
      'Restore from a clean backup only after the entry point is found, and change all admin, hosting and database passwords.',
      'Report to BGD e-GOV CIRT, especially for government and organisation sites.'
    ),
    evidence_checklist: bullets('Screenshots of the defaced page', 'Web server, FTP and admin logs', 'List of recently changed files'),
  },
  {
    type: 'Misinformation / Defamation',
    severity: 'Medium',
    keywords: 'fake news,rumor,rumour,defamation,false post,hate speech,communal post,fake screenshot,edited screenshot,false allegation',
    description: 'False, edited or hateful content spreading online about a person, group or organisation',
    category: 'content',
    recommended_specialization: SPEC.general,
    requires_expert: 0,
    preliminary_guidance: lines(
      'Do not share or retaliate; amplifying the post spreads it further.',
      'Capture screenshots with the link, account name and date, then report the post on the platform.',
      'If it risks violence or targets a community, tell the local police or call 999.',
      'Consider a legal consultation before making public statements; keep your own clarification factual and calm.'
    ),
    evidence_checklist: bullets('Post link, account name and timestamp', 'Screenshots of the original and shares', 'Original unedited version if available'),
  },
  {
    type: 'Child Online Exploitation',
    severity: 'Critical',
    keywords: 'child abuse online,child exploitation,child photos shared,minor blackmailed,grooming,child pornography',
    description: 'A child is being groomed, blackmailed or exploited online',
    category: 'harassment',
    recommended_specialization: SPEC.general,
    requires_expert: 1,
    preliminary_guidance: lines(
      'If a child is in immediate danger, call 999 now.',
      'Do not open, save, forward or screenshot sexual images of a child - possessing or sharing them can cause further harm. Note only usernames, profile links, phone numbers and dates.',
      'Stop contact between the child and the offender, block the account and keep the child supported and not blamed.',
      'Report to the police (Police Cyber Support for Women also assists women and children) and to the platform.'
    ),
    evidence_checklist: bullets('Usernames, profile links and phone numbers', 'Dates and platforms involved', 'Written notes of what the child reported (no sexual images)'),
  },
];

/* ---------------------------------------------------------------
 * Which official channels each template should point to
 * ------------------------------------------------------------- */
const channelMap = {
  DDoS: ['cirt-bgd-egov'],
  Phishing: ['bank-mfs-fraud-line', 'cirt-bgd-egov', 'police-cid-cyber'],
  Malware: ['cirt-bgd-egov', 'police-cid-cyber'],
  'Unauthorized Access': ['police-cid-cyber', 'cirt-bgd-egov'],
  'SQL Injection': ['cirt-bgd-egov'],
  'Cross-Site Scripting': ['cirt-bgd-egov'],
  'Brute Force': ['cirt-bgd-egov'],
  Ransomware: ['cirt-bgd-egov', 'police-cid-cyber'],
  'Phishing SMS': ['bank-mfs-fraud-line', 'btrc', 'police-cid-cyber'],
  'Malicious Email Attachment': ['cirt-bgd-egov'],
  'Online Fraud': ['bank-mfs-fraud-line', 'police-cid-cyber', 'bangladesh-bank-cipc'],
  'Identity Theft': ['police-cid-cyber', 'btrc', 'meta-account-recovery'],
  'Cyber Harassment': ['police-pcsw', 'national-emergency-999', 'meta-account-recovery'],
  'Social Media Hacking': ['meta-account-recovery', 'police-cid-cyber'],
  'Mobile Banking Fraud': ['bkash-helpline', 'bank-mfs-fraud-line', 'police-cid-cyber', 'bangladesh-bank-cipc'],
  'Data Breach': ['cirt-bgd-egov', 'police-cid-cyber'],
  Spyware: ['police-cid-cyber', 'police-pcsw'],
  Unknown: ['police-cid-cyber'],

  'Sextortion / Intimate Image Abuse': ['police-pcsw', 'national-emergency-999', 'stopncii', 'meta-account-recovery'],
  'Fake Profile / Impersonation': ['meta-account-recovery', 'police-pcsw', 'police-cid-cyber'],
  'Fake Job / Overseas Job Scam': ['bank-mfs-fraud-line', 'police-cid-cyber'],
  'F-commerce Fraud': ['bank-mfs-fraud-line', 'police-cid-cyber', 'bangladesh-bank-cipc'],
  'Fake Call / Vishing Fraud': ['bank-mfs-fraud-line', 'bkash-helpline', 'btrc', 'police-cid-cyber'],
  'Card / Internet Banking Fraud': ['bank-mfs-fraud-line', 'bangladesh-bank-cipc', 'police-cid-cyber'],
  'Investment / Ponzi Scam': ['police-cid-cyber', 'bank-mfs-fraud-line', 'bangladesh-bank-cipc'],
  'Fake Prize / Lottery Scam': ['btrc', 'bank-mfs-fraud-line'],
  'Fake Government Service / NID Scam': ['cirt-bgd-egov', 'police-cid-cyber'],
  'SIM Swap / Unauthorized SIM': ['btrc', 'bkash-helpline', 'bank-mfs-fraud-line', 'police-cid-cyber'],
  'Digital Loan App Harassment': ['police-cid-cyber', 'police-pcsw'],
  'Malicious Mobile App (Fake APK)': ['bkash-helpline', 'bank-mfs-fraud-line', 'cirt-bgd-egov'],
  'Business Email Compromise': ['bank-mfs-fraud-line', 'police-cid-cyber', 'cirt-bgd-egov'],
  'Website Defacement': ['cirt-bgd-egov', 'police-cid-cyber'],
  'Misinformation / Defamation': ['police-cid-cyber', 'national-emergency-999', 'meta-account-recovery'],
  'Child Online Exploitation': ['national-emergency-999', 'police-pcsw', 'police-cid-cyber'],
};

module.exports = { baseline, baselineExperts, guidance, newTemplates, channelMap, SPEC };
