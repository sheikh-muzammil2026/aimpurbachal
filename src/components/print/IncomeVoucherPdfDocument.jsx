"use client";

import React from "react";
import siteConfig from "@/config/siteConfig";
import { sanitizeFeeHeadLabel } from "@/lib/financeLateFee";
import { amountToBanglaWords } from "@/components/print/VoucherSharedParts";
import {
  Document,
  Page,
  View,
  Text,
  Image,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";

// Register HindSiliguri Bangla Fonts with fallback
try {
  Font.register({
    family: "HindSiliguri",
    fonts: [
      {
        src: "https://raw.githubusercontent.com/google/fonts/main/ofl/hindsiliguri/HindSiliguri-Regular.ttf",
        fontWeight: "normal",
      },
      {
        src: "https://raw.githubusercontent.com/google/fonts/main/ofl/hindsiliguri/HindSiliguri-Bold.ttf",
        fontWeight: "bold",
      },
    ],
  });
} catch (e) {
  console.warn("Font registration notice:", e);
}

// English to Bengali digit translator
export const toBanglaNum = (val) => {
  if (val === null || val === undefined) return "";
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(val).replace(/[0-9]/g, (d) => bnDigits[d]);
};

// Formats a number with comma separators in Bengali
export const formatAmountBangla = (num) => {
  if (num === null || num === undefined) return "০";
  const parsed = Number(num) || 0;
  return toBanglaNum(parsed.toLocaleString("en-IN"));
};

// Pure Black & White Monochrome Palette
const BW = {
  black: "#000000",
  dark: "#333333",
  muted: "#555555",
  tint: "#f3f4f6",
  white: "#ffffff",
};

// Paper-Saving A4 Landscape (841.89pt × 595.28pt = 297mm × 210mm):
// Top Half (841.89pt × 297.64pt = 297mm × 105mm):
//   Each 420.94pt × 297.64pt (148.5mm × 105mm) cell contains a 90° clockwise
//   rotated 277.8pt × 399.68pt (98mm × 141mm) card => Header on RIGHT, Footer on LEFT
// Bottom Half (841.89pt × 297.64pt = 297mm × 105mm): Completely blank white space
const styles = StyleSheet.create({
  page: {
    backgroundColor: BW.white,
    padding: 0,
    fontFamily: "HindSiliguri",
    color: BW.black,
    flexDirection: "column",
  },
  topHalf: {
    width: "100%",
    height: "50%",
    flexDirection: "row",
    position: "relative",
    borderBottomWidth: 0.75,
    borderBottomColor: BW.muted,
    borderBottomStyle: "dashed",
  },
  bottomBlankHalf: {
    width: "100%",
    height: "50%",
    backgroundColor: BW.white,
  },
  copyCell: {
    width: "50%",
    height: "100%",
    paddingVertical: 9.92,
    paddingHorizontal: 10.63,
    position: "relative",
    overflow: "hidden",
  },
  slotInner: {
    width: 399.68,
    height: 277.8,
    position: "relative",
    overflow: "hidden",
  },
  rotatedCard: {
    position: "absolute",
    left: 60.94,
    top: -60.94,
    width: 277.8,
    height: 399.68,
    transform: "rotate(90deg)",
    transformOrigin: "center center",
  },
  centerCutGuide: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: "50%",
    borderLeftWidth: 0.75,
    borderLeftColor: BW.muted,
    borderLeftStyle: "dashed",
  },
  outerFrame: {
    width: "100%",
    height: "100%",
    borderWidth: 1.5,
    borderColor: BW.black,
    padding: 1.5,
    backgroundColor: BW.white,
  },
  innerFrame: {
    width: "100%",
    height: "100%",
    borderWidth: 0.5,
    borderColor: BW.black,
    paddingVertical: 6,
    paddingHorizontal: 7,
    flexDirection: "column",
    justifyContent: "space-between",
    position: "relative",
  },
  headerBlock: {
    borderBottomWidth: 1,
    borderBottomColor: BW.black,
    paddingBottom: 4,
    marginBottom: 4,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 0.8,
    borderColor: BW.black,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoImage: {
    width: 20,
    height: 20,
    objectFit: "contain",
  },
  headerCenter: {
    flex: 1,
    paddingLeft: 5,
    alignItems: "center",
  },
  instName: {
    fontSize: 9.2,
    fontWeight: "bold",
    color: BW.black,
    textAlign: "center",
  },
  instAddress: {
    fontSize: 6.2,
    color: BW.dark,
    textAlign: "center",
    marginTop: 0.5,
  },
  headerSubRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 3,
  },
  receiptBadge: {
    backgroundColor: BW.black,
    borderRadius: 2.5,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  receiptTitleText: {
    fontSize: 6.5,
    fontWeight: "bold",
    color: BW.white,
  },
  copyBadge: {
    backgroundColor: BW.tint,
    borderWidth: 0.8,
    borderColor: BW.black,
    borderRadius: 2.5,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  copyBadgeText: {
    fontSize: 6.5,
    fontWeight: "bold",
    color: BW.black,
  },
  metaBox: {
    borderWidth: 0.7,
    borderColor: BW.black,
    paddingVertical: 3,
    paddingHorizontal: 5,
    marginBottom: 4,
  },
  metaRowDashed: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 0.4,
    borderBottomColor: BW.muted,
    borderBottomStyle: "dashed",
    paddingBottom: 1.5,
    marginBottom: 1.5,
  },
  metaRowLast: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  metaText: {
    fontSize: 6.6,
    color: BW.black,
    fontWeight: "bold",
  },
  metaMuted: {
    fontSize: 6.6,
    color: BW.dark,
  },
  table: {
    borderWidth: 0.8,
    borderColor: BW.black,
    marginBottom: 3,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: BW.tint,
    borderBottomWidth: 0.8,
    borderBottomColor: BW.black,
    paddingVertical: 2.2,
    paddingHorizontal: 3,
  },
  tableHeaderCell: {
    fontSize: 6.8,
    fontWeight: "bold",
    color: BW.black,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: BW.black,
    paddingVertical: 2,
    paddingHorizontal: 3,
    alignItems: "center",
  },
  tableCell: {
    fontSize: 6.8,
    color: BW.black,
  },
  colSl: { width: "10%", textAlign: "center" },
  colHead: { width: "62%", paddingLeft: 3 },
  colAmount: { width: "28%", textAlign: "right", paddingRight: 2 },
  totalRow: {
    flexDirection: "row",
    backgroundColor: BW.tint,
    paddingVertical: 2.8,
    paddingHorizontal: 3,
    alignItems: "center",
  },
  totalLabel: {
    width: "72%",
    fontSize: 7.2,
    fontWeight: "bold",
    color: BW.black,
    textAlign: "right",
    paddingRight: 4,
  },
  totalAmount: {
    width: "28%",
    fontSize: 7.5,
    fontWeight: "bold",
    color: BW.black,
    textAlign: "right",
    paddingRight: 2,
  },
  bottomBlock: {
    marginTop: "auto",
  },
  wordsBox: {
    borderWidth: 0.6,
    borderColor: BW.black,
    paddingVertical: 2.5,
    paddingHorizontal: 5,
    marginBottom: 3,
  },
  wordsText: {
    fontSize: 6.5,
    fontWeight: "bold",
    color: BW.black,
  },
  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 18,
    paddingBottom: 4,
    paddingHorizontal: 6,
  },
  signatureBlock: {
    width: "43%",
    alignItems: "center",
    borderTopWidth: 0.8,
    borderTopColor: BW.black,
    paddingTop: 2,
  },
  signatureTitle: {
    fontSize: 6.5,
    fontWeight: "bold",
    color: BW.black,
    textAlign: "center",
  },
  footerLine: {
    borderTopWidth: 0.5,
    borderTopColor: BW.black,
    paddingTop: 2.5,
    textAlign: "center",
    fontSize: 5.5,
    color: BW.dark,
  },
});

const PAYMENT_METHOD_BN = {
  Cash: "নগদ",
  Bank: "ব্যাংক",
  Cheque: "চেক",
  Bkash: "বিকাশ",
  bKash: "বিকাশ",
  Nagad: "নগদ (মোবাইল)",
  "Mobile Banking": "মোবাইল ব্যাংকিং",
};

// Single 148.5mm × 105mm Slot with 90° Clockwise Rotated Monochrome Voucher Copy
function VoucherMonochromePdfCopy({ tx, copyType, baseUrl = "" }) {
  const isStudent =
    tx.payerType === "student" ||
    Boolean(tx.studentId) ||
    Boolean(tx.studentName) ||
    (tx.payerName && tx.payerName.includes(" / "));

  let displayName = "N/A";
  let subInfo = "";

  if (isStudent) {
    displayName =
      tx.studentName ||
      (tx.payerName && tx.payerName.includes(" / ")
        ? tx.payerName.split(" / ")[0]
        : tx.payerName) ||
      "N/A";
    const stId =
      tx.studentId ||
      (tx.payerName && tx.payerName.includes(" / ")
        ? tx.payerName.split(" / ")[1]
        : "") ||
      "";
    const cls = tx.className || "";
    subInfo = stId ? `${stId}${cls ? ` (${cls})` : ""}` : cls;
  } else {
    displayName =
      tx.donorName ||
      (tx.payerName && tx.payerName.includes(" / ")
        ? tx.payerName.split(" / ")[0]
        : tx.payerName) ||
      "N/A";
    subInfo = "দাতা / অনুদানকারী";
  }

  const logoUrl = baseUrl
    ? `${baseUrl}${siteConfig.assets.logo}`
    : siteConfig.assets.logo;

  const copyLabel =
    copyType === "office" ? "অফিস কপি" : "স্টুডেন্ট / দাতা কপি";

  const rawItems =
    Array.isArray(tx.items) && tx.items.length > 0 ? tx.items : [];
  const sanitizedItems = rawItems.map((it) => ({
    ...it,
    head: sanitizeFeeHeadLabel(it.head) || "সাধারণ আয়",
    amount: Number(it.amount) || 0,
  }));
  const explicitLateFee = Number(tx.lateFee) || 0;
  const hasLateFeeItem = sanitizedItems.some((it) =>
    String(it.head || "").includes("বিলম্ব"),
  );
  const displayItems =
    explicitLateFee > 0 && !hasLateFeeItem
      ? [...sanitizedItems, { head: "বিলম্ব ফি", amount: explicitLateFee }]
      : sanitizedItems;

  const discount = Number(tx.discount) || 0;
  const grandTotal = Number(tx.totalIncome) || 0;
  const paymentMethodLabel =
    PAYMENT_METHOD_BN[tx.paymentMethod] || tx.paymentMethod || "নগদ";

  const institutionNameBn =
    siteConfig.name?.headerBn || siteConfig.name?.bn || siteConfig.name?.en;
  const footerText = [
    siteConfig.contacts?.phoneBn?.[0] || siteConfig.contacts?.phone?.[0],
    siteConfig.contacts?.whatsappBn || siteConfig.contacts?.whatsapp
      ? `WA: ${siteConfig.contacts?.whatsappBn || siteConfig.contacts?.whatsapp}`
      : "",
    siteConfig.contacts?.domain,
    siteConfig.contacts?.email,
    siteConfig.socials?.facebookHandle
      ? `FB: ${siteConfig.socials.facebookHandle}`
      : "",
    siteConfig.socials?.youtubeHandle
      ? `YT: ${siteConfig.socials.youtubeHandle}`
      : "",
  ]
    .filter(Boolean)
    .join("  •  ");

  return (
    <View style={styles.copyCell}>
      <View style={styles.slotInner}>
        <View style={styles.rotatedCard}>
          <View style={styles.outerFrame}>
            <View style={styles.innerFrame}>
              <View>
                {/* Header (Sits on RIGHT edge after 90° clockwise rotation) */}
                <View style={styles.headerBlock}>
                  <View style={styles.headerTopRow}>
                    <View style={styles.logoBox}>
                      <Image src={logoUrl} style={styles.logoImage} alt="Logo" />
                    </View>
                    <View style={styles.headerCenter}>
                      <Text style={styles.instName}>{institutionNameBn}</Text>
                      <Text style={styles.instAddress}>
                        {siteConfig.address.bn}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.headerSubRow}>
                    <View style={styles.receiptBadge}>
                      <Text style={styles.receiptTitleText}>আদায় রসিদ</Text>
                    </View>
                    <View style={styles.copyBadge}>
                      <Text style={styles.copyBadgeText}>{copyLabel}</Text>
                    </View>
                  </View>
                </View>

                {/* 3-Row × 2-Column Metadata Grid */}
                <View style={styles.metaBox}>
                  <View style={styles.metaRowDashed}>
                    <Text style={styles.metaText}>
                      রসিদ নং: {tx.receiptNo || "N/A"}
                    </Text>
                    <Text style={styles.metaText}>
                      তারিখ: {toBanglaNum(tx.date || "")}
                    </Text>
                  </View>
                  <View style={styles.metaRowDashed}>
                    <Text style={styles.metaText}>নাম: {displayName}</Text>
                    <Text style={styles.metaText}>
                      মাস: {toBanglaNum(tx.month || "—")}
                    </Text>
                  </View>
                  <View style={styles.metaRowLast}>
                    <Text style={styles.metaMuted}>
                      {isStudent ? "আইডি ও শ্রেণি: " : "ধরন: "}
                      {subInfo || "সাধারণ"}
                    </Text>
                    <Text style={styles.metaMuted}>
                      মাধ্যম: {paymentMethodLabel}
                    </Text>
                  </View>
                </View>

                {/* Compact Fee Table */}
                <View style={styles.table}>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.tableHeaderCell, styles.colSl]}>ক্র.</Text>
                    <Text style={[styles.tableHeaderCell, styles.colHead]}>
                      আয়ের খাত ও বিবরণ
                    </Text>
                    <Text style={[styles.tableHeaderCell, styles.colAmount]}>
                      টাকা
                    </Text>
                  </View>

                  {displayItems.slice(0, 8).map((item, index) => (
                    <View key={index} style={styles.tableRow}>
                      <Text style={[styles.tableCell, styles.colSl]}>
                        {toBanglaNum(index + 1)}
                      </Text>
                      <Text style={[styles.tableCell, styles.colHead]}>
                        {item.head}
                      </Text>
                      <Text
                        style={[
                          styles.tableCell,
                          styles.colAmount,
                          { fontWeight: "bold" },
                        ]}
                      >
                        ৳ {formatAmountBangla(item.amount)}
                      </Text>
                    </View>
                  ))}

                  {discount > 0 && (
                    <View style={styles.tableRow}>
                      <Text style={[styles.tableCell, styles.colSl]}>-</Text>
                      <Text style={[styles.tableCell, styles.colHead]}>
                        ছাড় / ডিসকাউন্ট
                      </Text>
                      <Text
                        style={[
                          styles.tableCell,
                          styles.colAmount,
                          { fontWeight: "bold" },
                        ]}
                      >
                        - ৳ {formatAmountBangla(discount)}
                      </Text>
                    </View>
                  )}

                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>সর্বমোট আদায়কৃত টাকা:</Text>
                    <Text style={styles.totalAmount}>
                      ৳ {formatAmountBangla(grandTotal)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Bottom (LEFT edge after 90° clockwise rotation) */}
              <View style={styles.bottomBlock}>
                <View style={styles.wordsBox}>
                  <Text style={styles.wordsText}>
                    কথায়: {amountToBanglaWords(grandTotal)}।
                    {tx.description
                      ? ` (${sanitizeFeeHeadLabel(tx.description)})`
                      : ""}
                  </Text>
                </View>

                <View style={styles.signatureRow}>
                  <View style={styles.signatureBlock}>
                    <Text style={styles.signatureTitle}>আদায়কারীর স্বাক্ষর</Text>
                  </View>
                  <View style={styles.signatureBlock}>
                    <Text style={styles.signatureTitle}>অফিস সিল / অনুমোদন</Text>
                  </View>
                </View>

                <Text style={styles.footerLine}>{footerText}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

// Paper-Saving A4 Landscape Monochrome PDF Document (90° Rotated Copies):
// Top Half (297mm × 105mm) = Student/Donor Copy (LEFT / BOTTOM upright) + Office Copy (RIGHT / TOP upright)
// Bottom Half (297mm × 105mm) = Completely blank white space
export default function IncomeVoucherPdfDocument({ tx, baseUrl = "" }) {
  if (!tx) return null;

  return (
    <Document
      title={`${siteConfig.idCard?.orgCode || siteConfig.name.initials}-Income-Voucher-${tx.receiptNo || "Receipt"}`}
      author={siteConfig.name.en}
      subject="Official Monochrome Income Receipt (A4 Landscape 90° Rotated Top-Half)"
    >
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* Top Half (297mm × 105mm) */}
        <View style={styles.topHalf}>
          <VoucherMonochromePdfCopy
            tx={tx}
            copyType="client"
            baseUrl={baseUrl}
          />
          <View style={styles.centerCutGuide} />
          <VoucherMonochromePdfCopy
            tx={tx}
            copyType="office"
            baseUrl={baseUrl}
          />
        </View>

        {/* Bottom Half (297mm × 105mm) — Completely Blank */}
        <View style={styles.bottomBlankHalf} />
      </Page>
    </Document>
  );
}
