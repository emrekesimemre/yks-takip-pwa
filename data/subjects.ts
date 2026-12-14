export type Topic = {
  id: string;
  title: string;
  order: number;
};

export type Course = {
  [key: string]: Topic[];
};

export type Curriculum = {
  TYT: Course;
  AYT: Course;
};

function topics(idPrefix: string, titles: string[]): Topic[] {
  return titles.map((title, index) => ({
    id: `${idPrefix}-${index + 1}`,
    title,
    order: index + 1,
  }));
}

// ÖSYM 2026 YKS müfredatına uygun konu listesi
// Kaynak: MEB/ÖSYM resmi konu-kazanım listesi (2026)
export const masterCurriculum: Curriculum = {
  TYT: {
    Türkçe: topics("tyt-tur", [
      "Sözcükte Anlam",
      "Söz Yorumu",
      "Deyim ve Atasözü",
      "Cümlede Anlam",
      "Paragrafta Anlatım Teknikleri",
      "Paragrafta Konu-Ana Düşünce",
      "Paragrafta Yapı",
      "Paragrafta Yardımcı Düşünce",
      "Ses Bilgisi",
      "Yazım Kuralları",
      "Noktalama İşaretleri",
      "Sözcüğün Yapısı",
      "Sözcük Türleri",
      "Fiiller",
      "Fiilimsiler",
      "Cümle Ögeleri",
      "Cümle Türleri",
      "Anlatım Bozuklukları",
    ]),
    Matematik: topics("tyt-mat", [
      "Sayılar",
      "Sayı Basamakları",
      "Bölme ve Bölünebilme",
      "EBOB-EKOK",
      "Rasyonel Sayılar",
      "Basit Eşitsizlikler",
      "Mutlak Değer",
      "Üslü Sayılar",
      "Köklü Sayılar",
      "Çarpanlara Ayırma",
      "Oran Orantı",
      "Problemler",
      "Denklem Çözme",
      "Kümeler-Kartezyen Çarpım",
      "Fonksiyonlar",
      "Permütasyon",
      "Kombinasyon",
      "Binom",
      "Olasılık",
      "İstatistik",
      "2.Dereceden Denklemler",
      "Karmaşık Sayılar",
      "Polinomlar",
    ]),
    Geometri: topics("tyt-geo", [
      "Doğruda ve Üçgende Açılar",
      "Üçte ve Özel Üçgenler",
      "Üçgende Trigonometrik Bağıntılar",
      "İkizkenar ve Eşkenar Üçgende Alan",
      "Benzerlik",
      "Açıortay",
      "Üçgenin Yardımcı Elemanları",
      "Doğruda Açı",
      "Özel Üçgen",
      "Açı-Kenar Bağıntıları",
      "Katı Cisimler",
      "Yamuk",
      "Çokgenler",
      "Çember ve Daire",
      "Analitik Düzlem ve Noktanın Analizi",
      "Dörtgenler",
      "Doğrunun Analitiği",
      "Çember Analitiği",
      "Trigonometri",
    ]),
    Fizik: topics("tyt-fiz", [
      "Fizik Bilimine Giriş",
      "Madde ve Özellikleri",
      "Hareket ve Kuvvet Yasaları",
      "İş, Güç ve Enerji",
      "Isı ve Sıcaklık",
      "Basınç",
      "Kaldırma Kuvveti",
      "Elektrik ve Manyetizma",
      "Dalgalar",
      "Optik",
      "Modern Fizik Teknolojisi",
    ]),
    Kimya: topics("tyt-kim", [
      "Kimya Bilimi",
      "Atom ve Periyodik Sistem",
      "Modern Atom Teorisi, Gazlar, Çözeltiler",
      "Kimyasal Türler Arası Etkileşimler",
      "Kimyasal Hesaplamalar",
      "Asit, Baz ve Tuz",
      "Maddenin Halleri",
      "Karışımlar",
      "Endüstride ve Canlılarda Enerji",
      "Kimya Her Yerde",
    ]),
    Biyoloji: topics("tyt-bio", [
      "Biyoloji Bilimi",
      "Yaşam Biriminin Bulunduğu Yapılar",
      "Temel Elemanlar",
      "Canlıların Temel Bileşenleri",
      "Canlıların Çeşitliliği ve Sınıflandırılması",
      "Hücre Bölünmesi ve Üreme",
      "Kalıtım",
      "Modern Genetik Uygulamaları",
      "Ekosistem Ekolojisi",
      "Komünite ve Popülasyon Ekolojisi",
    ]),
    Tarih: topics("tyt-tar", [
      "Tarih Bilimi",
      "Uygarlığın Doğuşu ve İlk Uygarlıklar",
      "İlk Türk Devletleri",
      "İslam Tarihi ve Uygarlığı",
      "İlk Türk-İslam Devletleri",
      "Türkiye Tarihi",
      "Yeniçağ Tarihi",
      "Orta Çağ Avrupa",
      "Dünya Güçlü Osmanlı Devleti",
      "Osmanlı Kültür ve Medeniyeti",
      "Arayışı Yılları",
      "19. Yüzyıl Osmanlı ve Diploması",
      "En Uzun Yüzyıl",
      "20. YY Başlarında Osmanlı Devleti",
      "Milli Mücadele – Milli Mücadelede Dönüm Noktaları",
      "Kurtuluş Savaşında Cepheler",
      "Türk İnkılabı",
      "Atatürkçülük ve Atatürk İlkeleri",
      "Çağdaş Türk Tarihi",
      "Türk Dış Politikası",
    ]),
    Coğrafya: topics("tyt-cog", [
      "Doğa ve İnsan",
      "Dünya'nın Şekli ve Hareketleri",
      "Harita Bilgisi",
      "Coğrafi Konum",
      "Atmosfer",
      "İklim",
      "İklim Tipleri ve Bitki Örtüsü",
      "Yer Şekillenme",
      "Su Kaynakları",
      "Toprak",
      "İç Kuvvetler",
      "Ekosistem",
      "Ekonomik Faaliyetler",
      "İlk Medeniyetler ve Şehirler",
      "Nüfus",
      "Nüfus Politikaları",
      "Göç ve Şehirleşme",
      "Türkiye'de Nüfus ve Yerleşme",
      "Türkiye'nin Ekonomik Coğrafyası",
      "Türkiye'nin Jeopolitik Konumu",
      "Bölgesel Kalkınma Projeleri",
      "Küresel ve Bölgesel Örgütler",
      "Ülkeler Arası Etkileşimler",
      "Bölgeler ve Ülkeler",
      "Çevre ve Toplum",
      "Doğal Afetler",
    ]),
    Felsefe: topics("tyt-fel", [
      "Bilgi Felsefesi",
      "Varlık Felsefesi",
      "Ahlak Felsefesi",
      "Sanat Felsefesi",
      "Din Felsefesi",
      "Siyaset Felsefesi",
      "Bilim Felsefesi",
      "Mantık Konuları",
      "Psikoloji Konuları",
      "Sosyoloji Konuları",
    ]),
    "Din Kültürü": topics("tyt-din", [
      "İbadetler",
      "İnanç",
      "Hz. Muhammed (SAW)",
      "Kur'an-ı Kerim'in Temel Kavramları",
      "İslam Düşüncesinde Tasavvufi Yorumlar",
      "İslam ve Bilim",
      "Ahlak ve Değerler",
      "İnançta Birleşme ve Farklılaşma",
      "Din, Şiddet ve Medeniyet",
      "Vahiy ve Akıl",
    ]),
  },
  AYT: {
    Edebiyat: topics("ayt-ede", [
      "Anlam Bilgisi",
      "Dil Bilgisi",
      "Şiir Türleri",
      "Edebi Sanatlar",
      "Edebi Akımlar",
      "İslamiyet Öncesi ve Dönemi Türk Edebiyatı",
      "Divan Edebiyatı",
      "Halk Edebiyatı",
      "Tanzimat Edebiyatı",
      "Servet-i Fünun",
      "Fecr-i Ati Edebiyatı",
      "Milli Edebiyat",
      "Cumhuriyet Dönemi",
      "Dünya Edebiyatı",
      "Çağdaş Türk Edebiyatı",
      "Eser Özetleri",
    ]),
    Matematik: topics("ayt-mat", [
      "TYT Konuları",
      "2.Dereceden Denklemler",
      "Karmaşık Sayılar",
      "Kümeler",
      "Fonksiyonlar",
      "Polinomlar",
      "Parabol",
      "Eşitsizlikler",
      "Permütasyon, Kombinasyon, Olasılık",
      "Binom",
      "Diziler ve Seriler",
      "Logaritma",
      "Limit ve Süreklilik",
      "Türev",
      "İntegral",
    ]),
    Geometri: topics("ayt-geo", [
      "Açılar ve Üçgenler",
      "İkizkenar Üçgen",
      "Eşkenar Üçgen",
      "Üçgende Alan",
      "Benzerlik",
      "Üçte ve Özel Üçgenler",
      "Açı-Kenar Bağıntıları",
      "Katı Cisimler",
      "Yamuk",
      "Çokgenler",
      "Çember ve Daire",
      "Analitik Düzlem ve Noktaların Analizi",
      "Dörtgenler",
      "Doğrunun Analitiği",
      "Çember Analitiği",
      "Trigonometri",
    ]),
    Coğrafya: topics("ayt-cog", [
      "Dünya'nın Şekli ve Hareketleri",
      "Harita Bilgisi",
      "Atmosfer",
      "Ekosistem",
      "Ekonomik Faaliyetler",
      "İlk Medeniyetler ve Şehirler",
      "Nüfus",
      "Nüfus Politikaları",
      "Göç ve Şehirleşme",
      "Türkiye'nin Ekonomik Coğrafyası",
      "Türkiye'nin Jeopolitik Konumu",
      "Bölgesel Kalkınma Projeleri",
      "Küresel ve Bölgesel Örgütler",
      "Ülkeler Arası Etkileşimler",
      "Bölgeler ve Ülkeler",
      "Çevre ve Toplum",
      "Doğal Afetler",
    ]),
    Tarih: topics("ayt-tar", [
      "Tarih Bilimi",
      "Uygarlığın Doğuşu ve İlk Uygarlıklar",
      "İlk Türk Devletleri",
      "İslam Tarihi ve Uygarlığı",
      "İlk Türk-İslam Devletleri",
      "Türkiye Tarihi",
      "Yeniçağ Tarihi",
      "Orta Çağ Avrupa",
      "Dünya Güçlü Osmanlı Devleti",
      "Osmanlı Kültür ve Medeniyeti",
      "Arayışı Yılları",
      "19. Yüzyıl Osmanlı ve Diploması",
      "En Uzun Yüzyıl",
      "20. YY Başlarında Osmanlı Devleti",
      "Milli Mücadele – Milli Mücadelede Dönüm Noktaları",
      "Kurtuluş Savaşında Cepheler",
      "Türk İnkılabı",
      "Atatürkçülük ve Atatürk İlkeleri",
      "Çağdaş Türk Tarihi",
      "Türk Dış Politikası",
    ]),
    "Din K./Fel.": topics("ayt-dkf", [
      "Bilgi Felsefesi",
      "Varlık Felsefesi",
      "Ahlak Felsefesi",
      "Sanat Felsefesi",
      "Siyaset Felsefesi",
      "Bilim Felsefesi",
      "Mantık Konuları",
      "Psikoloji Konuları",
      "Sosyoloji Konuları",
      "Hz. Muhammed (SAW)",
      "Kur'an-ı Kerim'in Anlaşılması ve Kavranması",
      "İslamiyet'te İbadetler",
      "İslam ve Bilim",
      "İnançta Birleşme ve Ayrılık, Barış",
      "Din, Şiddet ve Medeniyet",
      "Vahiy ve Akıl",
    ]),
    Fizik: topics("ayt-fiz", [
      "Kuvvet, Tork ve Denge",
      "Madde ve Makineler",
      "Hareket",
      "Enerji",
      "Elektrik Alan ve Potansiyel",
      "Manyetik Alan ve Manyetik Kuvvet",
      "Elektrik ve Manyetizma",
      "Paralel Levhalar ve Sığa",
      "Alternatif Akım ve Transformatörler",
      "Çembersel Hareket",
      "Kütle Çekim ve Kepler Yasaları",
      "Basit Harmonik Hareket",
      "Dalga Mekaniği ve Elektromanyetik",
      "Dalgalar",
      "Atom Modelleri",
      "Modern Fizik Teknolojisi",
    ]),
    "Biyoloji Kimya": topics("ayt-bikim", [
      "Modern Atom Teorisi, Gazlar, Çözeltiler",
      "Termokimya ve Çözeltilerin Enerjisi",
      "Kimyasal Tepkimelerde Enerji",
      "Asit-Baz Dengesi ve Çözünürlük Dengesi",
      "Nükleer Kimya",
      "Hidrokarbonlar ve Türevleri",
      "Sinir Sistemi ve Endokrin Sistem",
      "Duyu Organları ve Sindirim Sistemi",
      "Dolaşım ve Bağışıklık Sistemi",
      "Solunum ve Boşaltım Sistemi",
      "Üreme Sistemi ve Embriyoloji",
      "Kalıtım ve Popülasyon Ekolojisi",
      "Modern Genetik Uygulamaları",
      "Ekosistem Ekolojisi",
      "Komünite ve Popülasyon Ekolojisi",
    ]),
  },
};


export const grade9EnglishTopics = topics("g9-ing", [
  "Studying Abroad",
  "My Environment",
  "Movies and Entertainment",
  "Human in Nature",
  "Inspirational People",
  "Bridging Cultures",
  "World Heritage",
  "Emergency and Health",
]);

// MEB 9. Sınıf Müfredatı (TYMM - Türkiye Yüzyılı Maarif Modeli)
export const grade9Curriculum: Course = {
  "Türk Dili ve Edebiyatı": topics("g9-tur", [
    "Sözün İnceliği: Okuma - Şiir",
    "Sözün İnceliği: Okuma - Deneme",
    "Sözün İnceliği: Dinleme/İzleme - Mülakat",
    "Anlam Arayışı: Okuma - Hikâye",
    "Anlam Arayışı: Okuma - Anı",
    "Anlam Arayışı: Dinleme/İzleme - Şiir",
    "Anlamın Yapı Taşları: Okuma - Hikâye",
    "Anlamın Yapı Taşları: Okuma - Gezi Yazısı",
    "Anlamın Yapı Taşları: Dinleme/İzleme - Belgesel",
    "Dilin Zenginliği: Okuma - Roman",
    "Dilin Zenginliği: Okuma - Eleştiri",
    "Dilin Zenginliği: Dinleme/İzleme - Otobiyografi",
  ]),
  Matematik: topics("g9-mat", [
    "Sayılar: Gerçek Sayıların Üslü ve Köklü Gösterimleri ile Yapılan İşlemler",
    "Sayılar: Gerçek Sayı Aralıklarının Gösterimi ve Küme Sembollerinin Kullanımı",
    "Sayılar: Sayı Kümeleri ve İşlem Özellikleri",
    "Sayılar: Gerçek Sayıların İşlem Özelliklerini Cebirsel Olarak İfade Etme",
    "Nicelikler ve Değişimler: Doğrusal Fonksiyonlar ve Nitel Özellikleri",
    "Nicelikler ve Değişimler: Mutlak Değer Fonksiyonu ve Nitel Özellikleri",
    "Nicelikler ve Değişimler: Doğrusal Fonksiyonlarla İfade Edilebilen Denklem ve Eşitsizlikler",
    "Geometrik Şekiller: Üçgende Açı ve Kenarla İlgili Özellikler ve İlişkiler",
    "Eşlik ve Benzerlik: Geometrik Dönüşümler",
    "Eşlik ve Benzerlik: Eşlik ve Benzerlik Koşulları",
    "Eşlik ve Benzerlik: Benzer Üçgenler Oluşturma",
    "Eşlik ve Benzerlik: Tales, Öklid ve Pisagor Teoremleri",
    "Eşlik ve Benzerlik: Eşlik ve Benzerlik Problemleri",
    "Algoritma ve Bilişim: Algoritma Temelli Problemler",
    "Algoritma ve Bilişim: Mantık Bağlaçları ve Niceleyiciler",
    "Algoritma ve Bilişim: Mantık Bağlaçları ve Niceleyicilerin Algoritmik Problemlerde Kullanımı",
    "İstatistiksel Araştırma Süreci: Tek Nicel Değişkenli Veri Dağılımları",
    "İstatistiksel Araştırma Süreci: Başkaları Tarafından Oluşturulan Veri Dağılımlarını İnceleme",
    "Veriden Olasılığa: Deneysel Olasılık",
    "Veriden Olasılığa: Teorik Olasılık",
  ]),
  Fizik: topics("g9-fiz", [
    "Fizik Bilimi ve Kariyer Keşfi: Fizik Bilimi ve Alt Dalları",
    "Fizik Bilimi ve Kariyer Keşfi: Fizik Bilimine Yön Verenler ve Kariyer Keşfi",
    "Kuvvet ve Hareket: Temel-Türetilmiş ve Skaler-Vektörel Nicelikler",
    "Kuvvet ve Hareket: Vektörler ve Vektörlerin Toplanması",
    "Kuvvet ve Hareket: Doğadaki Temel Kuvvetler",
    "Kuvvet ve Hareket: Hareket ve Hareket Türleri",
    "Akışkanlar: Basınç ve Sıvılarda Basınç",
    "Akışkanlar: Açık Hava Basıncı",
    "Akışkanlar: Kaldırma Kuvveti",
    "Akışkanlar: Bernoulli İlkesi",
    "Enerji: İç Enerji, Isı ve Sıcaklık İlişkisi",
    "Enerji: Öz Isı, Isı Sığası ve Termometreler",
    "Enerji: Hâl Değişimi ve Isıl Denge",
    "Enerji: Isı Aktarım Yolları ve Isı İletim Hızı",
  ]),
  Kimya: topics("g9-kim", [
    "Etkileşim: Kimya Hayattır (Günlük Hayat, Alt Disiplinler ve Güvenlik)",
    "Etkileşim: Atom Teorileri ve Atomun Yapısı",
    "Etkileşim: Atom Orbitalleri ve Elektron Dizilimi",
    "Etkileşim: Periyodik Tabloda Yer Bulma",
    "Etkileşim: Periyodik Özellikler (Atom Yarıçapı, İyonlaşma Enerjisi, Elektronegatiflik)",
    "Çeşitlilik: Etkileşimler (Metalik, İyonik, Kovalent Bağ ve Lewis Yapısı)",
    "Çeşitlilik: Molekül Polarlığı, Apolarlığı ve Bileşiklerin Adlandırılması",
    "Çeşitlilik: Moleküller Arası Etkileşimler (Dipol-Dipol, İyon-Dipol, London, Hidrojen Bağı)",
    "Çeşitlilik: Katılar ve Özellikleri (Amorf ve Kristal Katılar)",
    "Çeşitlilik: Sıvılar ve Özellikleri (Buhar Basıncı, Kaynama Noktası, Viskozite, Yüzey Gerilimi)",
    "Sürdürülebilirlik: Nanopartiküller ve Ekolojik Sürdürülebilirlik",
  ]),
  Biyoloji: topics("g9-biy", [
    "Yaşam: Biyolojinin Önemi ve Dönüm Noktaları",
    "Yaşam: Bilimin Doğası, Bilimsel Araştırma Süreçleri ve Bilim Etiği",
    "Yaşam: Canlıların Ortak Özellikleri",
    "Yaşam: İnorganik Moleküller (Su ve Mineraller)",
    "Yaşam: Organik Moleküller (Karbonhidrat, Lipit, Protein, Enzim, Nükleik Asit, Vitamin)",
    "Yaşam: Organik Moleküllerin Ayıraçları ve Enzim Aktivitesine Etki Eden Faktörler",
    "Organizasyon: Hücrenin Yapısı ve Organeller",
    "Organizasyon: Hücre Zarından Madde Geçişleri ve Pasif Geçiş",
    "Organizasyon: Sınıflandırmada Temel Yaklaşımlar ve Modern Sınıflandırma",
    "Organizasyon: Üç Üst Âlem Sistemi (Bakteriler, Arkeler, Ökaryotlar)",
    "Organizasyon: Biyoçeşitlilik",
  ]),
  Tarih: topics("g9-tar", [
    "Geçmişin İnşa Sürecinde Tarih: Tarih Öğrenmenin Faydaları",
    "Geçmişin İnşa Sürecinde Tarih: Tarihin Doğası",
    "Geçmişin İnşa Sürecinde Tarih: Tarihsel Bilginin Üretim Süreci",
    "Geçmişin İnşa Sürecinde Tarih: Tarih Araştırma ve Yazımında Dijital Dönüşüm",
    "Eski Çağ Medeniyetleri: Tarım Devrimi'nin Eski Çağ'a Etkileri",
    "Eski Çağ Medeniyetleri: Eski Çağ'da Yönetenler ve Savaşanlar",
    "Eski Çağ Medeniyetleri: Eski Çağ'da Hukuk",
    "Eski Çağ Medeniyetleri: Eski Çağ'da İnanç, Bilim ve Sanat",
    "Eski Çağ Medeniyetleri: Türklerde Konargöçer Yaşam",
    "Orta Çağ Medeniyetleri: Orta Çağ'daki Kitlesel Göçler",
    "Orta Çağ Medeniyetleri: Orta Çağ'daki Siyasi ve Askerî Gelişmeler",
    "Orta Çağ Medeniyetleri: Orta Çağ'da Ticaret Yolları",
    "Orta Çağ Medeniyetleri: Orta Çağ'da Bilim, Kültür ve Sanat",
  ]),
  Coğrafya: topics("g9-cog", [
    "Coğrafyanın Doğası: Coğrafya Biliminin Konusu, Bölümleri ve Gelişimi",
    "Mekânsal Bilgi Teknolojileri: Harita Okuryazarlığı ve Türkiye'nin Coğrafi Konumu",
    "Mekânsal Bilgi Teknolojileri: Mekânsal Bilgi Teknolojilerinin Bileşenleri",
    "Doğal Sistemler ve Süreçler: Hava Olayları ve İklim Sistemi",
    "Doğal Sistemler ve Süreçler: İklim Türleri ve İklim Sisteminde Yaşanan Değişiklikler",
    "Beşerî Sistemler ve Süreçler: Nüfusun Tarihsel Değişimi, Dağılışı ve Hareketleri",
    "Beşerî Sistemler ve Süreçler: Demografik Dönüşüm Süreci, Nüfus Piramitleri ve Politikaları",
    "Ekonomik Faaliyetler ve Etkileri: Doğal ve Beşerî Faktörler",
    "Afetler ve Sürdürülebilir Çevre: Tehlike, Risk, Afet Türleri ve Bütüncül Afet Yönetimi",
    "Bölgeler, Ülkeler ve Küresel Bağlantılar: Bölge Belirleme Kriterleri ve Bölge Sınırları",
  ]),
  "Din Kültürü": topics("g9-din", [
    "Allah-İnsan İlişkisi: İnsan ve İnsanın Yaratılışı",
    "Allah-İnsan İlişkisi: Doğruyu Arayan ve İbadet Eden Bir Varlık Olarak İnsan",
    "İslam'da İnanç Esasları: İman ve İmanın Mahiyeti",
    "İslam'da İnanç Esasları: İslam'da İman Esasları ve Bireye-Topluma Kazandırdıkları",
    "İslam'da İbadetler: İbadetin Kapsamı, Temel İbadetler ve İnsan-İbadet İlişkisi",
    "İslam'da Ahlak İlkeleri: Ahlakın Mahiyeti, Temel Unsurları ve Ahlaki Tutumlar",
    "Kur'an'a Göre Hz. Muhammed: Beşerî-Peygamberlik Yönü, Örnekliği ve Ehlibeyt Sevgisi",
  ]),
  İngilizce: grade9EnglishTopics,
};

// MEB 10. Sınıf Müfredatı (TYMM - Türkiye Yüzyılı Maarif Modeli)
export const grade10Curriculum: Course = {
  "Türk Dili ve Edebiyatı": topics("g10-tur", [
    "Sözün Ezgisi: Koşuk",
    "Sözün Ezgisi: Türkü",
    "Sözün Ezgisi: Masal",
    "Kelimelerin Ritmi: Gazel",
    "Kelimelerin Ritmi: Saf Şiir",
    "Kelimelerin Ritmi: Söyleşi (Edebî)",
    "Dünden Bugüne: Destan",
    "Dünden Bugüne: Mesnevi",
    "Dünden Bugüne: Fabl",
    "Nesillerin Mirası: Dede Korkut Hikâyeleri",
    "Nesillerin Mirası: Tanzimat Şiiri",
    "Nesillerin Mirası: Millî Edebiyat Dönemi'nde Hikâye",
  ]),
  Matematik: topics("g10-mat", [
    "Geometrik Şekiller: Dik Üçgende Trigonometrik Oranlar ve Trigonometrik Özdeşlikler",
    "Geometrik Şekiller: Üçgende Yardımcı Elemanlar",
    "Geometrik Şekiller: Üçgenin Alanı",
    "Geometrik Şekiller: Sinüs ve Kosinüs Teoremleri",
    "İstatistiksel Araştırma Süreci: İki Kategorik Değişkenli Veriler",
    "İstatistiksel Araştırma Süreci: Başkaları Tarafından Oluşturulan İki Kategorik Değişkenli Verileri İnceleme",
    "Sayılar: Bir Doğal Sayının Asal Çarpanları-Bölenleri",
    "Sayılar: En Büyük Ortak Bölen-En Küçük Ortak Kat",
    "Sayılar: Bölünebilme",
    "Nicelikler ve Değişimler: Gerçek Sayılarda Fonksiyon Olma Şartları",
    "Nicelikler ve Değişimler: Karesel Fonksiyon ve Nitel Özellikleri",
    "Nicelikler ve Değişimler: Karekök Fonksiyonu ve Nitel Özellikleri",
    "Nicelikler ve Değişimler: Rasyonel Fonksiyon ve Nitel Özellikleri",
    "Nicelikler ve Değişimler: Doğrusal, Karesel, Karekök ve Rasyonel Fonksiyonların Ters Fonksiyonları",
    "Nicelikler ve Değişimler: Gerçek Sayılarda Tanımlı Fonksiyonlarla İfade Edilebilen Denklem ve Eşitsizlikler",
    "Sayma, Algoritma ve Bilişim: Sayma Stratejileri",
    "Sayma, Algoritma ve Bilişim: Cebirsel ve Fonksiyonel İşlemlerin Algoritmik Yapısı",
    "Analitik İnceleme: Dik Koordinat Sisteminde Noktanın Analitik İncelenmesi",
    "Analitik İnceleme: Dik Koordinat Sisteminde Doğrunun Analitik İncelenmesi",
    "Veriden Olasılığa: Koşullu Olasılık",
    "Veriden Olasılığa: Bayes Teoremi",
  ]),
  Fizik: topics("g10-fiz", [
    "Kuvvet ve Hareket: Sabit Hızlı Hareket",
    "Kuvvet ve Hareket: Bir Boyutta Sabit İvmeli Hareket",
    "Enerji: İş, Enerji ve Güç",
    "Enerji: Enerji Biçimleri, Mekanik Enerji ve Enerji Kaynakları",
    "Elektrik: Basit Elektrik Devreleri, Elektrik Akımı ve Ohm Yasası",
    "Elektrik: Dirençlerin ve Üreteçlerin Bağlanması",
    "Elektrik: Elektrik Akımı Tehlikeleri ve Topraklamanın Önemi",
    "Dalgalar: Periyodik Hareketler ve Dalgaların Temel Kavramları",
    "Dalgalar: Dalgaların Sınıflandırılması ve Yayılma Sürati",
    "Dalgalar: Su Dalgalarında Yansıma ve Kırılma",
    "Dalgalar: Rezonans ve Deprem",
  ]),
  Kimya: topics("g10-kim", [
    "Etkileşim: Kimyasal Tepkimeler ve Tepkime Türleri",
    "Etkileşim: Mol Kavramı",
    "Etkileşim: Kimyasal Tepkime Denklemlerinin Denkleştirilmesi ve Stokiyometrik Hesaplamalar",
    "Etkileşim: Gazların Özellikleri ve Kinetik Moleküler Teori",
    "Etkileşim: Gaz Yasaları, İdeal Gaz Yasası ve Graham Difüzyon-Efüzyon Yasası",
    "Çeşitlilik: Çözünme Süreci, Çözünürlük ve Çözünürlüğe Etki Eden Faktörler",
    "Çeşitlilik: Çözeltilerin Sınıflandırılması ve Derişim Birimleri (Molarite, ppm)",
    "Çeşitlilik: Koligatif Özellikler (Kaynama Noktası Yükselmesi, Donma Noktası Düşmesi)",
    "Sürdürülebilirlik: Yeşil Kimya, Çevresel ve Ekolojik Sürdürülebilirlik",
  ]),
  Biyoloji: topics("g10-biy", [
    "Enerji: Canlılık İçin Enerjinin Önemi ve ATP",
    "Enerji: Işık Enerjisi Kullanılarak Besin Sentezi (Fotosentez) ve Hızına Etki Eden Faktörler",
    "Enerji: Işık Enerjisi Kullanılmadan Besin Sentezi (Kemosentez)",
    "Enerji: Sindirim ve İnsanda Sindirim",
    "Enerji: Hücresel Solunum (Oksijenli ve Oksijensiz Solunum) ve Fermantasyon",
    "Enerji: Besinlerin Solunuma Katılma Yolları ve Enerji-Metabolizma İlişkisi",
    "Ekoloji: Ekosistemin Bileşenleri ve Komünite-Popülasyon Etkileşimleri",
    "Ekoloji: Ekosistemdeki Madde-Enerji Akışı ve Madde Döngüleri",
    "Ekoloji: Ekolojik Sürdürülebilirlik, Çevre Sorunları, Ekolojik Ayak İzi ve Atık Yönetimi",
  ]),
  Tarih: topics("g10-tar", [
    "Türkistan'dan Türkiye'ye (1040-1299): Askerî Mücadeleler",
    "Türkistan'dan Türkiye'ye (1040-1299): Türk Devlet ve Ordu Teşkilatında Değişim",
    "Türkistan'dan Türkiye'ye (1040-1299): Sosyal Yaşam ve Ekonomik Faaliyetler",
    "Türkistan'dan Türkiye'ye (1040-1299): Türk-İslam Medeniyetinin Bilim, Kültür, Eğitim ve Sanat Etkileri",
    "Beylikten Devlete Osmanlı (1299-1453): Kuruluşuna Dair Görüşler, Siyasi ve Askerî Gelişmeler",
    "Beylikten Devlete Osmanlı (1299-1453): Ordu, Hukuk ve Toprak Sistemi",
    "Beylikten Devlete Osmanlı (1299-1453): İskân-İstimalet Politikası ile İlim ve İrfan Geleneği",
    "Cihan Devleti Osmanlı (1453-1683): Cihan Devleti Hâline Gelmesi, Yönetim ve Ordu Yapısında Değişim",
    "Cihan Devleti Osmanlı (1453-1683): Avrupalıların Sömürgeci Politikaları ve Osmanlı'da İsyanlar",
    "Cihan Devleti Osmanlı (1453-1683): Osmanlı Devleti'nde Bilim, Kültür, Eğitim ve Sanat",
  ]),
  Coğrafya: topics("g10-cog", [
    "Coğrafyanın Doğası: Coğrafi Bakış",
    "Mekânsal Bilgi Teknolojileri: CBS, Uzaktan Algılama ve Mekânsal Verilerin Haritalara Aktarılması",
    "Doğal Sistemler ve Süreçler: Tektonik Süreçler",
    "Doğal Sistemler ve Süreçler: İklim-Kayaç Yapısının Aşınma/Çözünme ve Yer Şekillerine Etkisi",
    "Beşerî Sistemler ve Süreçler: Yerleşmelerin Kuruluşu, Gelişimi ve Fonksiyonları",
    "Ekonomik Faaliyetler ve Etkileri: Ekonomik Sektörler ve Türkiye Ekonomisinin Sektörel Dağılımı",
    "Afetler ve Sürdürülebilir Çevre: Afetlerle Mücadele, Dirençli Yaşam Alanları ve Afet Bilinci",
    "Bölgeler, Ülkeler ve Küresel Bağlantılar: Türk Kültürünün Mekânsal Özellikleri",
  ]),
  Felsefe: topics("g10-fel", [
    "Felsefenin Doğası: Felsefenin Anlamı, Gelişimi, Özellikleri ve İşlevi",
    "Felsefe, Mantık ve Argümantasyon: Düşünme-Dil İlişkisi, Mantık ve Argümantasyon",
    "Varlık Felsefesi: Konusu, Temel Kavramları ve Temel Problemleri",
    "Bilgi Felsefesi: Konusu, Temel Kavramları ve Temel Problemleri",
    "Ahlak Felsefesi: Konusu, Temel Kavramları ve Temel Problemleri",
    "Estetik ve Sanat Felsefesi: Konusu, Temel Kavramları ve Temel Problemleri",
    "Siyaset Felsefesi: Konusu, Temel Kavramları ve Temel Problemleri",
    "Din Felsefesi: Konusu, Temel Kavramları ve Temel Problemleri",
    "Bilim Felsefesi: Konusu, Temel Kavramları ve Temel Problemleri",
  ]),
  "Din Kültürü": topics("g10-din", [
    "İslam'da Varlık ve Bilgi: Bilgi Kaynakları ve Allah-Âlem İlişkisi",
    "Allah'ı Tanımak: Allah'ın Varlığının Delilleri, İsim ve Sıfatları",
    "İslam'ın Evrensel Mesajları: Tevhit İlkesi, Adalet-Eşitlik, İslam ve Barış",
    "Din, Çevre ve Teknoloji: İnsan-Çevre Ahlakı ve Teknoloji Ahlakı",
    "İslam Düşüncesinde İtikadi-Siyasi ve Fıkhi Yorumlar: Yorum Farklılıkları, Ehlisünnet ve Şia",
  ]),
};

// 2028 YKS (TYMM) kuşağı TYT Müfredatı (9 ve 10. sınıf birleşimi)
export const tymmTytCurriculum: Course = {
  "Türk Dili ve Edebiyatı": [
    ...grade9Curriculum["Türk Dili ve Edebiyatı"],
    ...grade10Curriculum["Türk Dili ve Edebiyatı"],
  ],
  Matematik: [
    ...grade9Curriculum.Matematik,
    ...grade10Curriculum.Matematik,
  ],
  Fizik: [
    ...grade9Curriculum.Fizik,
    ...grade10Curriculum.Fizik,
  ],
  Kimya: [
    ...grade9Curriculum.Kimya,
    ...grade10Curriculum.Kimya,
  ],
  Biyoloji: [
    ...grade9Curriculum.Biyoloji,
    ...grade10Curriculum.Biyoloji,
  ],
  Tarih: [
    ...grade9Curriculum.Tarih,
    ...grade10Curriculum.Tarih,
  ],
  Coğrafya: [
    ...grade9Curriculum.Coğrafya,
    ...grade10Curriculum.Coğrafya,
  ],
  Felsefe: grade10Curriculum.Felsefe,
  "Din Kültürü": [
    ...grade9Curriculum["Din Kültürü"],
    ...grade10Curriculum["Din Kültürü"],
  ],
};

// 11. Sınıflar İçin Ortak Dersler (Zorunlu)
const grade11Common = {
  "Din Kültürü": topics("g11-din", [
    "Kader, İrade ve Sorumluluk: İnsan ve Kader, Akıl-İrade-Sorumluluk",
    "Din, Felsefe, Bilim ve Sanat: Din, Felsefe, Bilim ve Sanat İlişkisi",
    "İslam Medeniyeti ve Gönül Coğrafyamız: Medeniyetin Oluşumu, İzleri ve Geleceği",
    "İnançla İlgili Meseleler: İnançla İlgili Felsefi Yaklaşımlar, Kötülük Problemi ve Yeni Dinî Hareketler",
    "Yahudilik ve Hristiyanlık: Yahudilik ve Hristiyanlık",
  ]),
  İngilizce: topics("g11-ing-ortak", [
    "Future Jobs",
    "Hobbies and Skills",
    "Hard Times",
    "What a Life",
    "Back to the Past",
  ]),
};

// MEB 11. Sınıf Sayısal Müfredatı (TYMM - Türkiye Yüzyılı Maarif Modeli)
export const grade11SayisalCurriculum: Course = {
  ...grade11Common,
  Matematik: topics("g11-mat", [
    "İstatistiksel Araştırma Süreci: İki Nicel Değişkenli Veriler",
    "İstatistiksel Araştırma Süreci: Başkaları Tarafından Oluşturulan İki Nicel Değişkenli Verileri İnceleme",
    "Geometrik Şekiller: Dörtgenlerin Özellikleri ve Özel Dörtgenler Arasındaki İlişkiler",
    "Geometrik Şekiller: Çokgenlerin Sınıflandırılması, Dışbükey Çokgenler ve Çokgen Problemleri",
    "Nicelikler ve Değişimler (1): Trigonometrik Fonksiyonlar ve Nitel Özellikleri",
    "Nicelikler ve Değişimler (1): Trigonometrik Fonksiyonlarla İfade Edilebilen Denklemler",
    "Nicelikler ve Değişimler (2): Üstel Fonksiyonlar ve Üstel Fonksiyonların Ters Fonksiyonları",
    "Nicelikler ve Değişimler (2): Logaritmik Fonksiyonlar ve Nitel Özellikleri",
    "Nicelikler ve Değişimler (2): Üstel ve Logaritmik Fonksiyonlarla İfade Edilebilen Denklem ve Eşitsizlikler",
    "Nicelikler ve Değişimler (3): Fonksiyonların Bileşkesi",
    "Nicelikler ve Değişimler (3): Fonksiyonlarda Dört İşlem",
  ]),
  Fizik: topics("g11-fiz", [
    "Kuvvet ve Hareket: Serbest Düşme ve İki Boyutta Sabit İvmeli Hareket",
    "Kuvvet ve Hareket: Newton'ın Hareket Yasaları, Sürtünme Kuvveti ve Limit Hız",
    "Kuvvet ve Hareket: Düzgün Çembersel Hareket",
    "Elektrik ve Manyetizma: Elektriksel Kuvvet ve Elektriksel Alan",
    "Elektrik ve Manyetizma: Manyetik Alan ve Manyetik Kuvvet",
    "Elektrik ve Manyetizma: İndüksiyon Akımı ve Transformatörler",
    "Optik: Işık Şiddeti, Işık Akısı, Aydınlanma, Düzlem ve Küresel Aynalar",
    "Optik: Kırılma, Görünür Derinlik ve Fiber Optik",
    "Optik: Prizmalar ve Mercekler",
  ]),
  Kimya: topics("g11-kim", [
    "Etkileşim: Enerji (Tepkimelerde Enerji Değişimi, Bağ Enerjisi, Standart Oluşum Entalpisi)",
    "Etkileşim: Kimyasal Tepkimelerde Hız ve Tepkime Hızına Etki Eden Faktörler",
    "Çeşitlilik: Denge (Tersinir Tepkimeler, Denge Sabiti ve Dengeyi Etkileyen Faktörler)",
    "Çeşitlilik: Asit ve Baz Çözeltilerinde Denge (pH, Nötralleşme ve Titrasyon)",
    "Çeşitlilik: Çözünürlük Dengesi (Molar Çözünürlük ve Ortak İyon Etkisi)",
    "Sürdürülebilirlik: Nanoteknoloji, Yeşil Hidrojen Enerjisi, Mikroplastik ve Nanoplastikler",
  ]),
  Biyoloji: topics("g11-biy", [
    "Tepki: Canlılık ve Tepki (Uyaranlara Tepki Mekanizmaları)",
    "Tepki: Bitkilerde Tepki (Bitkisel Hormonlar, Tropizma ve Nasti Hareketleri)",
    "Tepki: Hayvanlarda Tepki (Duyu Reseptörleri, Sinir Sistemi ve Refleks Mekanizması)",
    "Tepki: Uyartıya Mekanik Tepki (Destek-Hareket ve İskelet Kaslarının Kasılması)",
    "Tepki: Bağışıklık (Doğal ve Kazanılmış Bağışıklık, Alerjik Tepkiler)",
    "Homeostazi: Homeostazinin Önemi, Homeostatik Süreçler ve Geri Bildirim",
    "Homeostazi: Sinir ve Endokrin Sistemlerin Homeostazideki İşlevi",
    "Homeostazi: Dolaşım, Solunum ve Boşaltım Sistemlerinin Homeostazideki İşlevi",
    "Homeostazi: Sistemlerin Eş Güdümlü Çalışması ve Homeostatik Süreçlerin Bozulması",
  ]),
  "Türk Dili ve Edebiyatı": topics("g11-tur", [
    "Bir Diyeceğim Var!: Karagöz Oyunu",
    "Bir Diyeceğim Var!: Mektup, Dilekçe ve E-Posta",
    "Kültür Yolculuğu: Hikâye ve Anı",
    "Kültür Yolculuğu: Orhun Abideleri ve Dîvânu Lugâti't-Türk",
    "Kültür Yolculuğu: Âşık Atışması",
    "Yaşamın İzinde: Roman, Biyografi ve Tezkire",
    "Yaşamın İzinde: Mülakat ve Radyo Tiyatrosu",
    "Hayatın Aynası: Tiyatro, Küçürek Hikâye ve Belgesel",
  ]),
  Tarih: topics("g11-tar", [
    "Değişen Dünyada Osmanlı (1683-1789): Siyasi ve Askerî Mücadeleler",
    "Değişen Dünyada Osmanlı (1683-1789): Lale Devri, 1755 Lizbon-1766 İstanbul Depremleri ve Sanayi Devrimi",
    "Dönüşüm Sürecinde Osmanlı (1789-1908): Fransız İhtilali ve Siyasi-Askerî-İdari Gelişmeler",
    "Dönüşüm Sürecinde Osmanlı (1789-1908): Bilim, Sanat, Teknoloji ve Sanayileşme Çabaları",
    "Savaşlar Sarmalında Osmanlı (1908-1918): Siyasi-Askerî Gelişmeler, Kitlesel Göç-Salgınlar ve İnsanlık Tarihine Katkıları",
  ]),
};

// MEB 11. Sınıf Eşit Ağırlık Müfredatı
export const grade11EsitAgirlikCurriculum: Course = {
  ...grade11Common,
  Matematik: grade11SayisalCurriculum.Matematik,
  "Türk Dili ve Edebiyatı": grade11SayisalCurriculum["Türk Dili ve Edebiyatı"],
  Tarih: grade11SayisalCurriculum.Tarih,
  Coğrafya: topics("g11-cog", [
    "Coğrafyanın Doğası: Mekânsal Sorunlar Karşısında Coğrafya Bilimi",
    "Mekânsal Bilgi Teknolojileri: Web Tabanlı CBS Uygulamaları",
    "Doğal Sistemler ve Süreçler: Su Kaynakları ve Türkiye'deki Su Kaynaklarının Etkileri",
    "Beşerî Sistemler ve Süreçler: Yerleşmelerin Mekânsal Organizasyonları ve Etki Alanları",
    "Ekonomik Faaliyetler ve Etkileri: Tarımsal Faaliyetler, Madenler, Enerji Kaynakları ve Sanayileşme",
    "Afetler ve Sürdürülebilir Çevre: Gezegen Sınırı, Küresel İklim Değişikliği ve Suyun Sürdürülebilir Kullanımı",
    "Bölgeler, Ülkeler ve Küresel Bağlantılar: Türkiye'nin Kültürel Hinterlandı ve Ülke Örnekleri",
  ]),
  Felsefe: topics("g11-fel", [
    "Çevre Sorunları ve Felsefe: Çevre-İnsan İlişkisi ve Çevre Etiği",
    "Teknoloji ve Hayat: Teknoloji-İnsan Hayatı, Ontolojik ve Aksiyolojik Problemler",
    "Akıl ve İnanç: Akıl-İnanç İlişkisine Yönelik Felsefi Sorular, Görüş ve Argümanlar",
    "Edebiyat ve Felsefe: Edebiyat-Felsefe İlişkisi ve Problemleri",
    "Hayatın Anlamı: Mutluluk-Hayat İlişkisi, Varoluş ve Kendi Olma Problemi",
    "Hukuk ve Felsefe: Hukuk-İnsan İlişkisi ve Hukukun Doğasına Yönelik Problemler",
  ]),
};

// MEB 11. Sınıf Sözel Müfredatı
export const grade11SozelCurriculum: Course = {
  ...grade11Common,
  "Türk Dili ve Edebiyatı": grade11SayisalCurriculum["Türk Dili ve Edebiyatı"],
  Tarih: grade11SayisalCurriculum.Tarih,
  Coğrafya: grade11EsitAgirlikCurriculum.Coğrafya,
  Felsefe: grade11EsitAgirlikCurriculum.Felsefe,
  Psikoloji: topics("g11-psi", [
    "Psikolojinin Temel Süreçleri",
    "Öğrenme, Bellek ve Düşünme",
    "Ruh Sağlığı ve Davranış Bozuklukları",
  ]),
  Sosyoloji: topics("g11-sos", [
    "Sosyolojiye Giriş",
    "Birey ve Toplum",
    "Toplumsal Yapı",
    "Toplumsal Değişme ve Gelişme",
    "Toplum ve Kurumlar",
  ]),
  Mantık: topics("g11-man", [
    "Mantığa Giriş",
    "Klasik Mantık (Kavram, Önerme, Çıkarım)",
    "Mantık ve Dil",
    "Sembolik Mantık",
  ]),
};

// MEB 11. Sınıf Dil Müfredatı
export const grade11DilCurriculum: Course = {
  ...grade11Common,
  İngilizce: topics("g11-ing-dil", [
    "Future Jobs and Career Paths",
    "Hobbies and Skills",
    "Hard Times and History",
    "What a Life! (Biographies)",
    "Back to the Past",
    "Open Your Heart (Feelings and Empathy)",
    "Facts Against Fiction",
    "Sports and Health",
  ]),
  "Türk Dili ve Edebiyatı": grade11SayisalCurriculum["Türk Dili ve Edebiyatı"],
  Tarih: grade11SayisalCurriculum.Tarih,
  Matematik: topics("g11-tmat", [
    "Sayılar ve Sayı Kümeleri",
    "Bölünebilme ve EBOB-EKOK",
    "Birinci Dereceden Denklemler ve Eşitsizlikler",
    "Oran-Orantı ve Temel Problemler",
    "Veri ve Temel İstatistik",
  ]),
};

// Language-neutral study groups for planning. Stable IDs survive reordering.
const ydtCurriculum: Course = {
  "Yabancı Dil": [
    { id: "ydt-vocab", title: "Kelime ve ifade bilgisi", order: 1 },
    { id: "ydt-grammar", title: "Dil bilgisi", order: 2 },
    { id: "ydt-cloze", title: "Boşluk doldurma", order: 3 },
    { id: "ydt-sentence", title: "Cümle tamamlama", order: 4 },
    { id: "ydt-reading", title: "Okuduğunu anlama", order: 5 },
    { id: "ydt-dialogue", title: "Diyalog ve durum soruları", order: 6 },
    { id: "ydt-meaning", title: "Anlamca yakın cümle", order: 7 },
    { id: "ydt-translation", title: "Çeviri", order: 8 },
    { id: "ydt-paragraph", title: "Paragraf bütünlüğü", order: 9 },
  ],
};

function defaultCurriculum(
  grade?: string,
  field?: string,
): Record<string, Course> {
  const g = grade || "12";

  if (g === "9") {
    return { "9. Sınıf": grade9Curriculum };
  }
  if (g === "10") {
    return {
      "10. Sınıf": grade10Curriculum,
      "9. Sınıf (Tekrar)": grade9Curriculum,
    };
  }
  if (g === "11") {
    const f = field || "sayisal";
    if (f === "esit-agirlik") {
      return { TYT: tymmTytCurriculum, "11. Sınıf": grade11EsitAgirlikCurriculum };
    }
    if (f === "sozel") {
      return { TYT: tymmTytCurriculum, "11. Sınıf": grade11SozelCurriculum };
    }
    if (f === "dil") {
      return { TYT: tymmTytCurriculum, "11. Sınıf": grade11DilCurriculum };
    }
    return { TYT: tymmTytCurriculum, "11. Sınıf": grade11SayisalCurriculum };
  }

  // Filter existing lists without regenerating topic IDs.
  const aytByField: Record<string, string[]> = {
    sayisal: ["Matematik", "Geometri", "Fizik", "Biyoloji Kimya"],
    "esit-agirlik": ["Matematik", "Geometri", "Edebiyat", "Coğrafya", "Tarih"],
    sozel: ["Edebiyat", "Coğrafya", "Tarih", "Din K./Fel."],
  };
  if (field === "dil") return { TYT: masterCurriculum.TYT, YDT: ydtCurriculum };
  const courses = field && aytByField[field];
  return {
    TYT: masterCurriculum.TYT,
    AYT: courses ? Object.fromEntries(Object.entries(masterCurriculum.AYT)
      .filter(([course]) => courses.includes(course))) : masterCurriculum.AYT,
  };
}

export const allCurriculums: Record<string, Course> = {
  "9. Sınıf": grade9Curriculum,
  "9. Sınıf (Dil)": grade9Curriculum,
  "9. Sınıf (Tekrar)": grade9Curriculum,
  "10. Sınıf": grade10Curriculum,
  "11. Sınıf (Sayısal)": grade11SayisalCurriculum,
  "11. Sınıf (Eşit Ağırlık)": grade11EsitAgirlikCurriculum,
  "11. Sınıf (Sözel)": grade11SozelCurriculum,
  "11. Sınıf (Dil)": grade11DilCurriculum,
  "TYT (TYMM)": tymmTytCurriculum,
  TYT: masterCurriculum.TYT,
  AYT: masterCurriculum.AYT,
  YDT: ydtCurriculum,
};

export function courseOptions(grade?: string, field?: string): Record<string, Course> {
  if (!grade || grade === "12" || grade === "mezun") return { ...masterCurriculum, YDT: ydtCurriculum };
  return defaultCurriculum(grade, field);
}

export function getCurriculumForStudent(grade?: string, field?: string, courseKeys?: string[]): Record<string, Course> {
  if (!courseKeys?.length) return defaultCurriculum(grade, field);
  const selected = new Set(courseKeys);
  const result: Record<string, Course> = {};
  for (const [section, courses] of Object.entries(courseOptions(grade, field))) {
    for (const [name, topics] of Object.entries(courses)) {
      if (selected.has(`${section}::${name}`)) (result[section] ??= {})[name] = topics;
    }
  }
  return result;
}
