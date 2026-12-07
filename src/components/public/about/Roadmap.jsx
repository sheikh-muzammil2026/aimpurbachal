// components/about/Roadmap.jsx
"use client";

export default function Roadmap({ data }) {
  const fallbackData = {
    title: "ভবিষ্যৎ পরিকল্পনা",
    subtitle: "একটি উন্নত দ্বীনি মারকায ও বিশ্ববিদ্যালয় হিসেবে রূপান্তরের রূপরেখা",
    steps: [
      { year: "২০২৭", title: "ডিজিটাল ই-লাইব্রেরি স্থাপন", desc: "হাজারো ইসলামী কিতাব ও আধুনিক রেফারেন্স বই সংবলিত একটি আন্তর্জাতিক মানের ডিজিটাল লাইব্রেরি তৈরি।" },
      { year: "২০২৮", title: "মহিলা শাখা (Female Wing) চালুকরণ", desc: "সম্পূর্ণ নিরাপদ ও স্বতন্ত্র ব্যবস্থাপনায় ছাত্রীদের জন্য হিফজ ও আলিয়া স্তরের শিক্ষা ব্যবস্থা প্রবর্তন।" },
      { year: "২০৩০", title: "কামিল ও উচ্চতর গবেষণা বিভাগ (ইফতা)", desc: "উচ্চতর ইসলামী ফিকহ ও ফতোয়া গবেষণার জন্য আন্তর্জাতিক মারকায স্থাপন করা।" }
    ]
  };

  const roadmapData = data || fallbackData;

  return (
    <div className="site-container">
      <div className="text-center mb-12">
        <h2 className="heading-primary flex items-center justify-center gap-3">
          <span className="hidden sm:inline text-accent">❖</span>
          {roadmapData.title}
          <span className="hidden sm:inline text-accent">❖</span>
        </h2>
        <p className="text-sm text-text-body mt-2">{roadmapData.subtitle}</p>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft"></div>
        </div>
      </div>

      <div className="relative border-l-2 border-border-soft ml-4 md:ml-32 space-y-12">
        {roadmapData.steps?.map((step, index) => (
          <div key={index} className="relative">
            {/* টাইমলাইন ইয়ার মার্কার */}
            <div className="absolute -left-4 md:-left-36 top-1 bg-accent text-white px-3 py-1 rounded-md text-sm font-bold shadow-md w-20 text-center">
              {step.year}
            </div>
            
            {/* টাইমলাইন ডট */}
            <div className="absolute -left-[9px] top-3 w-4 h-4 rounded-full bg-primary border-2 border-white"></div>
            
            {/* কন্টেন্ট বক্স */}
            <div className="bg-white border border-border-soft p-6 rounded-2xl shadow-sm ml-6 md:ml-0">
              <h4 className="text-xl font-bold text-primary mb-2">{step.title}</h4>
              <p className="text-sm text-text-body leading-relaxed">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
