// Yalnızca kurgusal öğrenci verileri kullanın. Dosyayı public/landing/ altına
// belirtilen adla ekleyip ilgili enabled değerini true yapın ve yeniden derleyin.
// Haftalık plan görseli etkinleştiğinde ana bölümde de gösterilir.
export const landingScreens = [
  { id: "scan", title: "Karne tarama", src: "/landing/karne-tarama.png", enabled: true },
  { id: "plan", title: "Haftalık plan", src: "/landing/haftalik-plan.png", enabled: true },
  { id: "report", title: "Veli gelişim raporu", src: "/landing/veli-raporu.png", enabled: true },
];

export const landingReports = [
  { title: "Örnek LGS Raporu (PDF)", src: "/landing/ornek-lgs-rapor.pdf", enabled: true },
  { title: "Örnek YKS Raporu (PDF)", src: "/landing/ornek-yks-rapor.pdf", enabled: true },
];
