"use client";

import React from "react";
import siteConfig from "@/config/siteConfig";
import { sanitizeFeeHeadLabel } from "@/lib/financeLateFee";
import { amountToBanglaWords } from "@/components/dashboard/finance/VoucherSharedParts";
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

// Strict Ink-Friendly Black & White Palette
const BW = {
  black: "#000000",
  dark: "#333333",
  muted: "#555555",
  white: "#ffffff",
};

// Exact 1/3 A4 Portrait dimensions in PDF points (1mm ≈ 2.83465pt)
const PAGE_WIDTH_PT = 595.28; // 210mm
const PAGE_HEIGHT_PT = 277.8; // 98mm
const FRAME_WIDTH_PT = 255.12; // 90mm (vertical height after 90° CW rotation)
const FRAME_HEIGHT_PT = 561.26; // 198mm (horizontal width after 90° CW rotation)

const styles = StyleSheet.create({
  page: {
    position: "relative",
    backgroundColor: BW.white,
    padding: 0,
    fontFamily: "HindSiliguri",
    color: BW.black,
    overflow: "hidden",
  },
  outerFrame: {
    position: "absolute",
    left: (PAGE_WIDTH_PT - FRAME_WIDTH_PT) / 2, // 170.08pt
    top: (PAGE_HEIGHT_PT - FRAME_HEIGHT_PT) / 2, // -141.73pt
    width: FRAME_WIDTH_PT,
    height: FRAME_HEIGHT_PT,
    transform: "rotate(90deg)",
    transformOrigin: "center",
    borderWidth: 1.5,
    borderColor: BW.black,
    padding: 2,
    backgroundColor: BW.white,
  },
  innerFrame: {
    width: "100%",
    height: "100%",
    borderWidth: 0.75,
    borderColor: BW.black,
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexDirection: "column",
    justifyContent: "space-between",
    backgroundColor: BW.white,
  },
  headerBlock: {
    borderBottomWidth: 1.5,
    borderBottomColor: BW.black,
    paddingBottom: 6,
    marginBottom: 8,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoBox: {
    width: 46,
    height: 34,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: BW.black,
    paddingHorizontal: 3,
    paddingVertical: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BW.white,
  },
  logoImage: {
    width: 38,
    height: 28,
    objectFit: "contain",
  },
  headerCenter: {
    flex: 1,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  instName: {
    fontSize: 12,
    fontWeight: "bold",
    color: BW.black,
    textAlign: "center",
  },
  instAddress: {
    fontSize: 7.5,
    color: BW.dark,
    textAlign: "center",
    marginTop: 1,
  },
  headerSubRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  receiptBadge: {
    backgroundColor: BW.white,
    borderWidth: 1.25,
    borderColor: BW.black,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  receiptTitleText: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: BW.black,
  },
  copyBadge: {
    backgroundColor: BW.white,
    borderWidth: 1,
    borderColor: BW.black,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  copyBadgeText: {
    fontSize: 8,
    fontWeight: "bold",
    color: BW.black,
  },
  metaBox: {
    borderWidth: 0.9,
    borderColor: BW.black,
    paddingVertical: 5,
    paddingHorizontal: 7,
    marginBottom: 8,
    backgroundColor: BW.white,
  },
  metaRowDashed: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 0.5,
    borderBottomColor: BW.muted,
    borderBottomStyle: "dotted",
    paddingBottom: 3,
    marginBottom: 3,
  },
  metaRowLast: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  metaText: {
    fontSize: 8.5,
    color: BW.black,
    fontWeight: "bold",
  },
  metaMuted: {
    fontSize: 8.5,
    color: BW.dark,
  },
  table: {
    borderWidth: 0.9,
    borderColor: BW.black,
    marginBottom: 6,
    backgroundColor: BW.white,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: BW.white,
    borderBottomWidth: 1.4,
    borderBottomColor: BW.black,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  tableHeaderCell: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: BW.black,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.6,
    borderBottomColor: BW.black,
    paddingVertical: 3.5,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  tableCell: {
    fontSize: 8.5,
    color: BW.black,
  },
  colSl: { width: "11%", textAlign: "center" },
  colHead: { width: "61%", paddingLeft: 4 },
  colAmount: { width: "28%", textAlign: "right", paddingRight: 3 },
  totalRow: {
    flexDirection: "row",
    backgroundColor: BW.white,
    borderTopWidth: 1.4,
    borderTopColor: BW.black,
    paddingVertical: 4.5,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  totalLabel: {
    width: "72%",
    fontSize: 9,
    fontWeight: "bold",
    color: BW.black,
    textAlign: "right",
    paddingRight: 5,
  },
  totalAmount: {
    width: "28%",
    fontSize: 9.2,
    fontWeight: "bold",
    color: BW.black,
    textAlign: "right",
    paddingRight: 3,
  },
  bottomBlock: {
    marginTop: "auto",
  },
  wordsBox: {
    borderWidth: 0.9,
    borderColor: BW.black,
    paddingVertical: 4,
    paddingHorizontal: 6,
    marginBottom: 6,
    backgroundColor: BW.white,
  },
  wordsText: {
    fontSize: 8.2,
    fontWeight: "bold",
    color: BW.black,
  },
  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 26,
    paddingBottom: 6,
    paddingHorizontal: 8,
  },
  signatureBlock: {
    width: "42%",
    alignItems: "center",
    borderTopWidth: 0.9,
    borderTopColor: BW.black,
    paddingTop: 3,
  },
  signatureTitle: {
    fontSize: 8.2,
    fontWeight: "bold",
    color: BW.black,
    textAlign: "center",
  },
  footerLine: {
    borderTopWidth: 0.8,
    borderTopColor: BW.black,
    paddingTop: 4,
    textAlign: "center",
    fontSize: 6.8,
    color: BW.black,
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

function VoucherA5PdfPage({ tx, copyType, baseUrl = "" }) {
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
  const originalTotal = grandTotal + discount;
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
    <Page size={[PAGE_WIDTH_PT, PAGE_HEIGHT_PT]} style={styles.page}>
      <View style={styles.outerFrame}>
        <View style={styles.innerFrame}>
          <View>
            {/* Header */}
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

            {/* Fee Items Table */}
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

              {displayItems.map((item, index) => (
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
                <>
                  <View style={styles.tableRow}>
                    <Text style={[styles.tableCell, styles.colSl]}>-</Text>
                    <Text style={[styles.tableCell, styles.colHead]}>মোট</Text>
                    <Text
                      style={[
                        styles.tableCell,
                        styles.colAmount,
                        { fontWeight: "bold" },
                      ]}
                    >
                      ৳ {formatAmountBangla(originalTotal)}
                    </Text>
                  </View>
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
                </>
              )}

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>সর্বমোট আদায়কৃত টাকা:</Text>
                <Text style={styles.totalAmount}>
                  ৳ {formatAmountBangla(grandTotal)}
                </Text>
              </View>
            </View>
          </View>

          {/* Bottom Block */}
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
    </Page>
  );
}

// Separate Monochrome Income Voucher PDF:
//   copyType="student" -> Student / Donor Copy only (স্টুডেন্ট / দাতা কপি)
//   copyType="office"  -> Office Copy only (অফিস কপি)
//   copyType="all"     -> Both copies as separate pages
export default function IncomeVoucherPdfDocument({
  tx,
  baseUrl = "",
  copyType = "all",
}) {
  if (!tx) return null;

  const showStudent = copyType === "all" || copyType === "student";
  const showOffice = copyType === "all" || copyType === "office";

  const copySuffix =
    copyType === "student"
      ? "Student-Copy"
      : copyType === "office"
        ? "Office-Copy"
        : "2-Copies";

  return (
    <Document
      title={`${siteConfig.idCard?.orgCode || siteConfig.name.initials}-Income-Voucher-${tx.receiptNo || "Receipt"}-${copySuffix}`}
      author={siteConfig.name.en}
      subject={`Official Black & White Income Receipt (${copySuffix})`}
    >
      {showStudent && (
        <VoucherA5PdfPage tx={tx} copyType="client" baseUrl={baseUrl} />
      )}
      {showOffice && (
        <VoucherA5PdfPage tx={tx} copyType="office" baseUrl={baseUrl} />
      )}
    </Document>
  );
}
