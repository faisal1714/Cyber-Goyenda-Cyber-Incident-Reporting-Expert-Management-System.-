/**
 * Official reporting channels used in Cyber Goyenda guidance.
 *
 * Contact details were checked against official / government pages and
 * reputable news coverage on 2026-11-19 (see `source_url`). Phone numbers and
 * e-mail addresses change - an admin should re-verify before go-live and
 * update `last_verified_at` after doing so.
 *
 * Deliberately NOT seeded because a reliable official number could not be
 * confirmed: Nagad / Rocket hotlines, CID Cyber Police Centre phone, BTRC phone.
 */
const VERIFIED_ON = '2026-11-19';

module.exports = [
  {
    code: 'national-emergency-999',
    name: 'National Emergency Service 999',
    organization: 'Bangladesh Government / Bangladesh Police',
    channel_type: 'emergency',
    phone: '999',
    email: null,
    website_url: null,
    description:
      'Use when someone is in immediate danger, is being blackmailed or threatened right now, or a child is at risk. Any cybercrime victim can also reach police cyber units through 999.',
    available_hours: '24/7',
    is_emergency: 1,
    source_url: 'https://www.tbsnews.net/bangladesh/crime/police-cyber-support-unit-received-25-complaints-within-6-hours-launch-158860',
  },
  {
    code: 'police-pcsw',
    name: 'Police Cyber Support for Women (PCSW)',
    organization: 'Bangladesh Police Headquarters',
    channel_type: 'police',
    phone: '01320000888',
    email: 'cybersupport.women@police.gov.bd',
    website_url: 'https://www.police.gov.bd/en/police_cyber_support_for_women',
    description:
      'Female officers help victims of online harassment, sextortion, fake profiles and image abuse (women and children) without having to visit a police station first. Also on Facebook as "Police Cyber Support for Women".',
    available_hours: null,
    is_emergency: 0,
    source_url: 'https://www.police.gov.bd/en/police_cyber_support_for_women',
  },
  {
    code: 'police-cid-cyber',
    name: 'CID Cyber Police Centre',
    organization: 'Criminal Investigation Department (CID), Bangladesh Police',
    channel_type: 'police',
    phone: null,
    email: null,
    website_url: null,
    description:
      'Police unit that handles online fraud, mobile financial account fraud and other cybercrime. Reachable through its official Facebook page "Cyber Police Centre, CID, Bangladesh Police", the nearest police station, or 999. Dhaka residents can also use the DMP Cyber Crime Investigation Division.',
    available_hours: null,
    is_emergency: 0,
    source_url: 'https://unb.com.bd/news/tag/52993',
  },
  {
    code: 'cirt-bgd-egov',
    name: 'BGD e-GOV CIRT (National CERT)',
    organization: 'Bangladesh Computer Council, ICT Division',
    channel_type: 'cert',
    phone: '+880255007183',
    email: 'cirt@cirt.gov.bd',
    website_url: 'https://www.cirt.gov.bd/incident-reporting/',
    description:
      'National computer incident response team. Report hacked websites, malware, ransomware, phishing campaigns, DDoS and data breaches - especially for organisations.',
    available_hours: null,
    is_emergency: 0,
    source_url: 'https://www.cirt.gov.bd/wp-content/uploads/2018/10/RFC2350-BGD-e-GOV-CIRT-description-v1.0.pdf',
  },
  {
    code: 'bangladesh-bank-cipc',
    name: 'Bangladesh Bank Customer Interest Protection Centre (CIPC)',
    organization: 'Bangladesh Bank',
    channel_type: 'financial',
    phone: '16236',
    email: 'bb.cipc@bb.org.bd',
    website_url: 'https://www.bb.org.bd/en/index.php/services/cipc_procedure',
    description:
      'Escalation point for complaints against banks, financial institutions and mobile financial service providers. Complain to your bank / MFS provider first, then escalate here if unresolved.',
    available_hours: null,
    is_emergency: 0,
    source_url: 'https://www.bb.org.bd/en/index.php/services/cipc_procedure',
  },
  {
    code: 'bkash-helpline',
    name: 'bKash Helpline',
    organization: 'bKash Limited',
    channel_type: 'financial',
    phone: '16247',
    email: null,
    website_url: 'https://www.bkash.com/en/customer-service/avoid-fraud',
    description:
      'Call immediately if you shared your PIN/OTP, sent money to a scammer or lost control of your bKash account, then change your PIN. Customer care is available 24/7.',
    available_hours: '24/7',
    is_emergency: 0,
    source_url: 'https://www.bkash.com/en/customer-service/avoid-fraud',
  },
  {
    code: 'bank-mfs-fraud-line',
    name: 'Your bank / mobile wallet fraud line',
    organization: 'Your bank or mobile financial service provider',
    channel_type: 'financial',
    phone: null,
    email: null,
    website_url: null,
    description:
      'Call the hotline printed on the back of your card or shown in your official banking / wallet app (not a number from an SMS, call or ad) and ask them to block the card, account or wallet and log a written complaint.',
    available_hours: null,
    is_emergency: 0,
    source_url: 'https://www.bb.org.bd/en/index.php/services/cipc_procedure',
  },
  {
    code: 'btrc',
    name: 'Bangladesh Telecommunication Regulatory Commission (BTRC)',
    organization: 'BTRC',
    channel_type: 'regulator',
    phone: null,
    email: null,
    website_url: 'https://btrc.gov.bd',
    description:
      'Telecom regulator. Use for SIM misuse, SIMs registered in your name without consent, scam calls/SMS and harmful content that needs to be reported for removal. Also contact your mobile operator.',
    available_hours: null,
    is_emergency: 0,
    source_url: 'https://btrc.gov.bd',
  },
  {
    code: 'stopncii',
    name: 'StopNCII.org',
    organization: 'StopNCII.org (SWGfL)',
    channel_type: 'platform',
    phone: null,
    email: null,
    website_url: 'https://stopncii.org',
    description:
      'Free tool that creates a digital fingerprint of intimate images on your own device so participating platforms can block them from being shared. The image itself is not uploaded.',
    available_hours: null,
    is_emergency: 0,
    source_url: 'https://stopncii.org',
  },
  {
    code: 'meta-account-recovery',
    name: 'Facebook / Instagram account recovery and reporting',
    organization: 'Meta',
    channel_type: 'platform',
    phone: null,
    email: null,
    website_url: 'https://www.facebook.com/hacked',
    description:
      'Official recovery flow for hacked Facebook accounts, plus in-app tools to report fake profiles, impersonation, harassment and scam pages.',
    available_hours: null,
    is_emergency: 0,
    source_url: 'https://www.facebook.com/hacked',
  },
].map((c) => ({ ...c, last_verified_at: VERIFIED_ON }));
