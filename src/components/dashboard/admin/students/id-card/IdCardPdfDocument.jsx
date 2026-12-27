import React from "react";
import siteConfig from "@/config/siteConfig";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";

// বাংলা ফন্ট রেজিস্ট্রেশন (ঐচ্ছিক কিন্তু সুনির্দিষ্ট রেন্ডারিংয়ের জন্য প্রস্তাবিত)
Font.register({
  family: "HindSiliguri",
  src: siteConfig.pdfTheme.fonts.bnRegular,
});

Font.register({
  family: "HindSiliguriBold",
  src: siteConfig.pdfTheme.fonts.bnBold,
});

const styles = StyleSheet.create({
  page: {
    padding: 15,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    backgroundColor: siteConfig.pdfTheme.white,
  },
  cardOuter: {
    width: "2.125in",
    height: "3.375in",
    borderWidth: 5,
    borderColor: siteConfig.pdfTheme.primary,
    padding: 2,
    borderRadius: 8,
    backgroundColor: siteConfig.pdfTheme.white,
  },
  cardInner: {
    width: "100%",
    height: "100%",
    borderWidth: 1.5,
    borderColor: siteConfig.pdfTheme.primaryDark,
    borderRadius: 5,
    padding: 4,
    flexDirection: "column",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerContainer: {
    width: "100%",
    borderBottomWidth: 1.5,
    borderBottomColor: siteConfig.pdfTheme.primary,
    paddingBottom: 2,
    alignItems: "center",
  },
  logo: {
    width: 44,
    height: 32,
    borderRadius: 4,
    objectFit: "contain",
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: siteConfig.pdfTheme.primary,
  },
  nameText: {
    fontSize: 9,
    fontFamily: "HindSiliguriBold",
    color: siteConfig.pdfTheme.black,
    textAlign: "center",
    marginBottom: 2,
  },
  infoText: {
    fontSize: 7.5,
    fontFamily: "HindSiliguri",
    color: siteConfig.pdfTheme.textBody,
    textAlign: "center",
    marginVertical: 0.5,
  },
  bold: {
    fontFamily: "HindSiliguriBold",
  },
  idTag: {
    fontSize: 8,
    fontFamily: "HindSiliguriBold",
    color: siteConfig.pdfTheme.primary,
    textAlign: "center",
  },
});

export const IdCardPdfDocument = ({ students, getStudentClassDetails }) => {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {students.map((student) => {
          const details = getStudentClassDetails(student);
          const studentPhoto =
            student.studentImage || student.photoUrl || siteConfig.assets.defaultAvatar;

          return (
            <View key={student._id} style={styles.cardOuter} wrap={false}>
              <View style={styles.cardInner}>
                {/* হেডার ও লোগো */}
                <View style={styles.headerContainer}>
                  <Image src={siteConfig.assets.logo} style={styles.logo} />
                </View>

                {/* স্টুডেন্ট ছবি */}
                <Image src={studentPhoto} style={styles.avatar} />

                {/* নাম ও তথ্য */}
                <View style={{ width: "100%", alignItems: "center" }}>
                  <Text style={styles.nameText}>
                    {student.studentNameBangla ||
                      student.studentNameEnglish ||
                      "N/A"}
                  </Text>
                  <Text style={styles.idTag}>
                    আইডি: {student.studentId || "N/A"}
                  </Text>
                  <Text style={styles.infoText}>
                    বিভাগ: {details.divisionName}
                  </Text>
                  <Text style={styles.infoText}>
                    শ্রেণি: {details.className}
                  </Text>
                  <Text style={styles.infoText}>
                    মোবাইল:{" "}
                    {student.fatherMobile || student.guardianMobile || "N/A"}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </Page>
    </Document>
  );
};
