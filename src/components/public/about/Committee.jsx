// components/about/Committee.jsx
"use client";

export default function Committee({ data }) {
  // ডাটাবেজ থেকে ডাটা না আসা পর্যন্ত ডামি ডাটা (Fallback Data)
  const fallbackData = {
    title: "পরিচালনা পর্ষদ",
    subtitle: "প্রতিষ্ঠানের সুষ্ঠু ও সুশৃঙ্খল পরিচালনার দায়িত্বে নিয়োজিত সম্মানিত ব্যক্তিবর্গ",
    members: [
      { id: 1, name: "আলহাজ্ব মো: ইউসুফ আলী", role: "সভাপতি", image: "" },
      { id: 2, name: "মাওলানা মাহমুদ হাসান", role: "সহ-সভাপতি", image: "" },
      { id: 3, name: "মুফতি আব্দুল্লাহ", role: "সাধারণ সম্পাদক", image: "" },
      { id: 4, name: "জনাব সিদ্দীকুর রহমান", role: "অর্থ সম্পাদক", image: "" },
    ]
  };

  const committee = data || fallbackData;

  return (
    <div className="site-container">
      {/* হেডিং সেকশন */}
      <div className="text-center mb-12">
        <h2 className="heading-primary flex items-center justify-center gap-3">
          <span className="hidden sm:inline text-accent">❖</span>
          {committee.title}
          <span className="hidden sm:inline text-accent">❖</span>
        </h2>
        <p className="text-sm text-text-body mt-2">
          {committee.subtitle}
        </p>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft"></div>
        </div>
      </div>

      {/* মেম্বার কার্ড গ্রিড */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {committee.members?.map((member, index) => (
          <div 
            key={member.id || index} 
            className="bg-white border border-border-soft rounded-2xl p-6 text-center shadow-md hover:shadow-xl transition-all duration-300 group hover:-translate-y-1"
          >
            {/* মেম্বার ইমেজ / প্লেসহোল্ডার */}
            <div className="w-24 h-24 rounded-full mx-auto p-1 border-2 border-primary bg-surface-tint flex items-center justify-center overflow-hidden shadow-inner mb-4">
              {member.image ? (
                <img src={member.image} alt={member.name} className="w-full h-full object-cover rounded-full" />
              ) : (
                <svg className="w-12 h-12 text-primary/50" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5-4-8-4z" />
                </svg>
              )}
            </div>

            {/* নাম ও পদবী */}
            <h4 className="text-base font-bold text-primary group-hover:text-accent transition-colors">
              {member.name}
            </h4>
            <p className="text-xs font-semibold text-primary mt-1 bg-surface-tint border border-border-soft py-1 px-3 rounded-full inline-block">
              {member.role}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
