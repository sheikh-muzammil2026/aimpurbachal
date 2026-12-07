// components/about/Vision.jsx
"use client";

export default function Vision({ data }) {
  // ডাটাবেজ থেকে ডাটা না আসা পর্যন্ত ডামি ডাটা (Fallback Data)
  const fallbackData = {
    title: "লক্ষ্য ও উদ্দেশ্য",
    visionTitle: "আমাদের লক্ষ্য (Vision)",
    visionText: "এমন একটি সমাজ বিনির্মাণ করা যেখানে প্রতিটি স্তরের মানুষ কুরআনের আলোয় আলোকিত হবে এবং সুন্নাহর প্রায়োগিক চর্চার মাধ্যমে ইহকালীন কল্যাণ ও পরকালীন মুক্তি লাভ করবে।",
    missionTitle: "আমাদের উদ্দেশ্য (Mission)",
    missions: [
      { id: 1, text: "পবিত্র কুরআনুল কারীমের সহীহ হিফজ সম্পন্ন করার পাশাপাশি প্রয়োজনীয় জেনারেল শিক্ষার সমন্বয় ঘটানো।" },
      { id: 2, text: "শিক্ষার্থীদের মাঝে উন্নত নৈতিকতা, তাকওয়া এবং সমাজসেবামূলক মানসিকতা গড়ে তোলা।" },
      { id: 3, text: "আধুনিক প্রযুক্তির সঠিক ব্যবহারের মাধ্যমে যুগোপযোগী ও মুখলিস দাঈ তৈরি করা।" },
    ]
  };

  const visionData = data || fallbackData;

  return (
    <div className="site-container">
      {/* হেডিং সেকশন */}
      <div className="text-center mb-12">
        <h2 className="heading-primary flex items-center justify-center gap-3">
          <span className="hidden sm:inline text-accent">❖</span>
          {visionData.title}
          <span className="hidden sm:inline text-accent">❖</span>
        </h2>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft"></div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* লক্ষ্য (Vision) কার্ড */}
        <div className="bg-primary text-white border border-border-soft/40 p-8 rounded-2xl shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-7xl font-serif select-none pointer-events-none">
            👁️‍🗨️
          </div>
          <h3 className="text-2xl font-bold text-border-soft mb-4 flex items-center gap-2">
            🕌 {visionData.visionTitle}
          </h3>
          <p className="text-surface-tint leading-relaxed text-justify">
            {visionData.visionText}
          </p>
        </div>

        {/* উদ্দেশ্য (Mission) কার্ড */}
        <div className="bg-white border border-border-soft p-8 rounded-2xl shadow-xl">
          <h3 className="text-2xl font-bold text-primary mb-4 flex items-center gap-2">
            🎯 {visionData.missionTitle}
          </h3>
          <ul className="space-y-4">
            {visionData.missions?.map((item, index) => (
              <li key={item.id || index} className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-accent text-white font-bold text-xs flex items-center justify-center mt-1">
                  {index + 1}
                </span>
                <p className="text-text-body leading-relaxed">
                  {item.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
