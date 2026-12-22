// 2026–2027 (2027 LGS) için 2018/2019 programı baz alınarak hizalandı; 2027–2028 döneminde 8. sınıf TYMM geçişi kontrol edilmeli.
import { examTemplates, type ForeignLanguage, type LgsCourseKey } from "@/data/examTemplates";
import type { Course } from "@/data/subjects";

// Keys persist in topic progress, independent of title and display order.
const units: Record<LgsCourseKey, Record<string, string>> = {
  "LGS-Turkce": {
    "sozcuk": "Sözcükte Anlam",
    "cumle": "Cümlede Anlam",
    "paragraf": "Paragrafta Anlam",
    "sanatlar": "Söz Sanatları",
    "fiilimsi": "Fiilimsiler",
    "ogeler": "Cümlenin Ögeleri",
    "cati": "Fiilde Çatı",
    "turler": "Cümle Türleri",
    "anlatim": "Anlatım Bozuklukları",
    "yazim": "Yazım Kuralları",
    "noktalama": "Noktalama İşaretleri",
    "metin": "Metin Türleri",
    "mantik": "Sözel Mantık ve Görsel Yorumlama",
  },
  "LGS-Matematik": {
    "carpanlar": "Çarpanlar ve Katlar",
    "uslu": "Üslü İfadeler",
    "koklu": "Kareköklü İfadeler",
    "veri": "Veri Analizi",
    "olasilik": "Basit Olayların Olma Olasılığı",
    "cebir": "Cebirsel İfadeler ve Özdeşlikler",
    "denklem": "Doğrusal Denklemler",
    "esitsizlik": "Eşitsizlikler",
    "ucgen": "Üçgenler",
    "benzerlik": "Eşlik ve Benzerlik",
    "donusum": "Dönüşüm Geometrisi",
    "cisimler": "Geometrik Cisimler",
  },
  "LGS-Fen": {
    "iklim": "Mevsimler ve İklim",
    "dna": "DNA ve Genetik Kod",
    "basinc": "Basınç",
    "madde": "Madde ve Endüstri",
    "makineler": "Basit Makineler",
    "enerji": "Enerji Dönüşümleri ve Çevre Bilimi",
    "elektrik": "Elektrik Yükleri ve Elektrik Enerjisi",
  },
  "LGS-Inkilap": {
    "kahraman": "Bir Kahraman Doğuyor",
    "uyanis": "Millî Uyanış: Bağımsızlık Yolunda Atılan Adımlar",
    "istiklal": "Millî Bir Destan: Ya İstiklal Ya Ölüm!",
    "cagdaslasma": "Atatürkçülük ve Çağdaşlaşan Türkiye",
    "demokrasi": "Demokratikleşme Çabaları",
    "dis-politika": "Atatürk Dönemi Türk Dış Politikası",
    "sonrasi": "Atatürk'ün Ölümü ve Sonrası",
  },
  "LGS-DKAB": {
    "kader": "Kader İnancı",
    "zekat": "Zekât ve Sadaka",
    "hayat": "Din ve Hayat",
    "orneklik": "Hz. Muhammed'in Örnekliği",
    "kuran": "Kur'an-ı Kerim ve Özellikleri",
  },
  "LGS-Dil": {
    "en-friendship": "Friendship",
    "en-teen": "Teen Life",
    "en-kitchen": "In the Kitchen",
    "en-phone": "On the Phone",
    "en-internet": "The Internet",
    "en-adventures": "Adventures",
    "en-tourism": "Tourism",
    "en-chores": "Chores",
    "en-science": "Science",
    "en-nature": "Natural Forces",
  },
};

export function getLgsCurriculum(language: ForeignLanguage = "EN"): Course {
  const courses: Course = {};
  for (const { key, name } of examTemplates.LGS.subjects) {
    const titles: Record<string, string> = key === "LGS-Dil" && language !== "EN" ? {} : units[key];
    courses[name] = Object.entries(titles).map(([slug, title], index) => ({
      id: `${key}-${slug}`, title, order: index + 1,
    }));
  }
  return courses;
}
