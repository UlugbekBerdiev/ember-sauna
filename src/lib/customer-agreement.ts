export const AGREEMENT_VERSION = "1.0" as const;

export const AGREEMENT_TITLE = "Mobile Sauna Rental Customer Agreement" as const;

export const AGREEMENT_FULL_TITLE =
  "Mobile Sauna Rental – Customer Agreement, Safety Rules & Liability Waiver" as const;

export const AGREEMENT_CHECKBOX_LABEL =
  "I have reviewed and agree to the Mobile Sauna Rental Customer Agreement, Safety Rules & Liability Waiver. I understand the risks associated with sauna use and agree to follow all safety instructions.";

export const AGREEMENT_REQUIRED_MESSAGE =
  "Please review and accept the Customer Agreement before continuing to payment.";

export type AgreementSection = {
  id: string;
  title: string;
  paragraphs: string[];
};

export const AGREEMENT_SECTIONS: AgreementSection[] = [
  {
    id: "customer-reservation",
    title: "Customer and reservation information",
    paragraphs: [
      "This agreement applies to every guest who books or uses an Ember Sauna Co. mobile sauna rental through MobileSaunaRent.com or by arrangement with Ember Sauna Co. The customer named on the reservation is responsible for sharing these rules with all guests and for the condition of the sauna, trailer, and site during the rental period.",
      "Reservation details (dates, check-in and check-out times, delivery address, and guest contact information) are confirmed at checkout or by Ember Sauna Co. for manual bookings. Changes must be requested by phone before the rental begins when possible.",
    ],
  },
  {
    id: "assumption-of-risk",
    title: "Assumption of risk",
    paragraphs: [
      "Sauna use involves inherent risks, including but not limited to high heat, dehydration, dizziness, fainting, burns, slips and falls, smoke or ash exposure from a wood stove, and injury from misuse of equipment. By accepting this agreement you acknowledge these risks and choose to participate voluntarily.",
      "You agree that Ember Sauna Co., its owners, and staff are not responsible for injury, illness, or property loss arising from ordinary sauna use or from failure to follow safety instructions, except to the extent required by applicable law.",
    ],
  },
  {
    id: "health-safety",
    title: "Health and personal safety",
    paragraphs: [
      "Do not use the sauna if you have a medical condition that makes heat exposure unsafe, including pregnancy (unless cleared by a physician), heart or circulatory conditions, respiratory illness, or if you are under the influence of alcohol, cannabis, or other impairing substances.",
      "Limit time in the heat, hydrate before and after sessions, exit immediately if you feel unwell, and never lock yourself inside. Cool down between rounds. Guests are responsible for knowing their own limits.",
    ],
  },
  {
    id: "wood-stove",
    title: "Wood stove and fire safety",
    paragraphs: [
      "The sauna uses a wood-fired stove. Follow the handoff instructions for lighting, tending, and extinguishing the fire. Keep flammable materials, clothing, towels, and children away from the stove, chimney, and hot surfaces.",
      "Do not use accelerants other than those approved at handoff. Never leave an active fire unattended outdoors near dry vegetation. Have a clear path away from the unit and know the location of any extinguisher or water source discussed at delivery.",
    ],
  },
  {
    id: "general-rules",
    title: "General sauna rules",
    paragraphs: [
      "Capacity is limited to six people at a time. Do not exceed capacity. Use the sauna only for its intended purpose. No glass containers inside the cabin when they create a slip or shatter hazard; clean spills promptly.",
      "Respect quiet hours and neighbors. Do not move the trailer, alter plumbing or electrical connections, or disable safety features. Fuel and operating guidance provided at delivery are part of this agreement.",
    ],
  },
  {
    id: "children-guests",
    title: "Children and guests",
    paragraphs: [
      "An adult 18 or older named on the reservation must be present for delivery and whenever the sauna is in use. Children and other guests remain the responsibility of the booking customer.",
      "Supervise children at all times near steps, heat, water, and the stove. Guests who cannot understand or follow safety instructions should not use the sauna unsupervised.",
    ],
  },
  {
    id: "trailer-property",
    title: "Trailer and property protection",
    paragraphs: [
      "Provide a suitable, level, reachable placement area. You are responsible for damage beyond normal wear, including burns to surrounding property, misuse of the stove or water system, missing accessories, or trailer damage during your rental.",
      "If a damage deposit applies, it will be disclosed before payment. Repair or replacement costs may be charged when chargeable damage is found after the rental.",
    ],
  },
  {
    id: "emergency",
    title: "Emergency procedures",
    paragraphs: [
      "In a medical or fire emergency, leave the sauna immediately, call 911, and then contact Ember Sauna Co. at (443) 537-0266 when it is safe to do so.",
      "If equipment malfunctions or conditions become unsafe (severe weather, uncontrolled fire, structural concern), stop use, secure the area as reasonably possible, and call us for guidance.",
    ],
  },
  {
    id: "liability",
    title: "Liability release and responsibility",
    paragraphs: [
      "To the fullest extent permitted by law, you release and hold harmless Ember Sauna Co. and its owners, employees, and agents from claims arising out of your use of the sauna, except for claims based on gross negligence or willful misconduct where such limitation is not allowed.",
      "You agree to follow all safety instructions, to inform guests of these rules, and to accept financial responsibility for damage or loss caused by misuse during your reservation.",
    ],
  },
  {
    id: "acknowledgment",
    title: "Customer acknowledgment",
    paragraphs: [
      "By checking the acceptance box at checkout or on an agreement invitation link, you confirm that you have read this Customer Agreement, Safety Rules & Liability Waiver (version noted at acceptance), understand it, and agree to its terms for yourself and your guests.",
      "Ember Sauna Co. may update this agreement for future bookings. Your reservation is governed by the version you accepted, which is stored with your booking record.",
    ],
  },
];

export type AgreementAcceptanceRecord = {
  agreementAccepted: true;
  agreementVersion: typeof AGREEMENT_VERSION;
  agreementTitle: typeof AGREEMENT_TITLE;
  agreementAcceptedAt: string;
  agreementTextSnapshot: string;
};

export function agreementPlainText(sections: AgreementSection[] = AGREEMENT_SECTIONS) {
  const lines = [
    AGREEMENT_FULL_TITLE,
    `Version ${AGREEMENT_VERSION}`,
    "",
  ];
  for (const section of sections) {
    lines.push(section.title);
    lines.push("");
    for (const paragraph of section.paragraphs) {
      lines.push(paragraph);
      lines.push("");
    }
  }
  return lines.join("\n").trim() + "\n";
}

/** Server-stamped acceptance for the current published version. */
export function stampAgreementAcceptance(now = new Date()): AgreementAcceptanceRecord {
  return {
    agreementAccepted: true,
    agreementVersion: AGREEMENT_VERSION,
    agreementTitle: AGREEMENT_TITLE,
    agreementAcceptedAt: now.toISOString(),
    agreementTextSnapshot: agreementPlainText(),
  };
}

export function hasAcceptedAgreement(body: Record<string, unknown>) {
  return body.agreementAccepted === true || body.policyAccepted === true;
}

export function bookingReadyForUse(input: {
  paymentStatus: string;
  agreementAccepted: boolean;
}) {
  const paidEnough = [
    "PAID",
    "FULLY_PAID",
    "DEPOSIT_PAID",
    "BALANCE_DUE",
    "PARTIALLY_PAID",
    "PARTIALLY_REFUNDED",
  ].includes(input.paymentStatus);
  return paidEnough && input.agreementAccepted;
}
