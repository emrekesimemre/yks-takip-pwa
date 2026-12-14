# MentorApp manuel kabul testi

Yaklaşık 45–60 dakika ayır. Önce **localhost** üzerinde çalış. Henüz Git'e gönderilmemiş değişiklikler Vercel Preview'da görünmez. Bu rehber boyunca canlı uygulamayı ve Compass'taki `test` veritabanını kapalı tut.

## 1. Doğru ortam ve giriş

- [ ] Proje klasöründe `git branch --show-current` çıktısı `development` olmalı. `.env.local` içinde MongoDB kullanıcısı `yks_development_user`, bağlantıdaki veritabanı `/yks-development`, `NEXTAUTH_URL` değeri `http://localhost:3000` olmalı. Bağlantının tamamını paylaşma.
- [ ] Önceden açtığın geliştirme sunucusunu kendi terminalinde Ctrl+C ile kapat. `npm run dev` çalıştır. Port 3000 doluysa önce eski süreci kontrol et. [Yerel uygulamayı](http://localhost:3000) aç. Turuncu şerit yalnızca Vercel Preview ortamında görünür.
- [ ] Google ile giriş yap. Adres çubuğunda hâlâ localhost olmalı. Yetkili hesabında Öğretmen Paneli açılmalı. Çıkış yapıp eski öğrenci adresini yenilediğinde öğrenci bilgileri görünmemeli. Tekrar giriş yap.
- [ ] Öğretmen Paneli'nde **TEST Ada** adlı 12. sınıf sayısal öğrenci oluştur. Hedefe “Tıp”, özel nota “GİZLİ-ADA-42” yaz. Veli adresi olarak yalnızca sana ait deneme adresi kullan.
- [ ] Compass'ta `yks-development → students` koleksiyonunu yenile. Filtreye `{"name":"TEST Ada"}` yaz. Tek kayıt ve doğru öğretmen olmalı. **Kayıt burada yoksa veya adres canlıya giderse dur.** Başka kayıt oluşturma.
- [ ] **TEST Bora** adlı 10. sınıf ikinci bir öğrenci aç. Varsa daha önce geliştirmede oluşturulmuş eski bir örnek kaydın konu, deneme, ödev ve notlarını değişiklik yapmadan not et. Gerçek öğrenci verisi kopyalama.

## 2. Profil, konu ilerlemesi ve dersler

- [ ] Boş öğrenci adı ve hatalı e-posta ile kaydı dene. Yeni öğrenci oluşmamalı. Ada'nın hedefini düzenle. Yenileyince yalnızca değiştirdiğin bilgiler güncellenmiş olmalı.
- [ ] Ada'da Genel İlerleme altında TYT Türkçe'den beş konuyu peş peşe işaretle. Birine 12 çözülen soru gir, hücreden çık. “Kaydedildi” sonrasında sayfayı yenile. Beş işaret ve 12 soru korunmalı.
- [ ] **Dersler ve hedef** içinde Türkçeyi kaldırıp kaydet. İlerleme hesabı ve gelişim raporu seçili derslere uymalı. Türkçeyi tekrar ekle. Beş işaret ve 12 soru yeniden görünmeli. Tüm dersleri kaldırınca kaydetme kapalı olmalı.
- [ ] Konu bitirme tarihini önce yarın, sonra dün olarak kaydet. Haftalık Plan'da seçtiğin tarih ve geçmiş tarih uyarısı görünmeli. “Otomatik tarihe dön” seçeneğini kaydet. Elle girilmiş tarih kalkmalı.
- [ ] Ada'nın alanını sırasıyla eşit ağırlık, sözel, dil ve tekrar sayısal yap. TYT ortak kalmalı, dilde YDT çıkmalı. Sayısala dönünce eski işaretler durmalı. Sınıf veya alan değişimi özel ders seçimini varsayılana döndürür.
- [ ] Bora'da 10. sınıf ve önceki sınıf tekrar konularını kontrol et. Ada'nın soru ve konu kayıtları Bora'da görünmemeli.

## 3. Haftalık plan ve öğretmen özeti

- [ ] Ada'nın boş planına aynı dersten iki tamamlanmamış konu seç. 20 ve 30 soru hedefi ver. Toplam 50 olmalı. İkinci konuyu kaldır. Genel İlerleme’de ilk konunun satırında hedef 20 olarak görünmeli. Aynı satırdaki “Bu hafta çözülen” kutusuna 15 gir. Hedef 20, çözülen 15 olmalı. Önceden toplam 12 soru varsa yeni toplam 27 olmalı.
- [ ] Yazdırma önizlemesinde yalnızca seçilen konu ve toplam 20 hedef görünmeli. Kaldırılan 30 hedefe dahil olmamalı. Baskıyı iptal et.
- [ ] Panele dön. “Plansız” filtresinde Bora görünmeli, planı olan Ada görünmemeli. “Aktif öğrenci” kartına basınca ikisi de listelenmeli.
- [ ] “Haftayı Sıfırla” onayını önce iptal et. Plan durmalı. Sonra onayla ve yenile. Yeni plan boş olmalı. Geçmiş haftalar plan ekranında görünmemeli. Excel’deki Haftalar sayfasında önceki hafta 15/20 olmalı.
- [ ] Yeni haftaya farklı bir konu ekle. Geçmişteki 15/20 değişmemeli.

## 4. Denemeler ve yazılılar

- [ ] Ada'ya iki farklı günde iki TYT denemesi ekle. İlkinde Türkçeye 20 doğru, 4 yanlış, 16 boş, ikincisinde 16 doğru, 4 yanlış, 20 boş gir. Diğer dersleri boş veya sıfır net bırak. İlk net **19**, ikinci net **15** olmalı. Sonuçları yenileyerek kontrol et.
- [ ] Öğretmen panelinde **Aktif öğrenci**, **Plansız** ve **Görüşme bekleyen** kartlarını kontrol et. Ada’nın **Deneme Analizi** bölümünden ikinci denemeyi düzenle. Güncel neti kontrol et ve önceki değerleri tekrar gir.
- [ ] Denemeyi silmeyi önce iptal et. Ardından fazladan bir örnek deneme oluşturup yalnızca onu sil. Diğer denemeler korunmalı.
- [ ] Yükleme özelliğinde mümkünse örnek karne kullan. Dış servise gerçek öğrenci belgesi yükleme. Bir ders sonucunu düzelt, yanlış konuları plana ekleyerek kaydet. Yenileyince düzeltilmiş net ve konular birlikte gelmeli. Eşleşmeyen konu varsa planda ve yazdırmada okunabilir görünmeli. Harici servis anahtarı yoksa bu adımı “denenmedi” olarak işaretle.
- [ ] Okul Notları'na özel ders ekle. İlk döneme 85,5 ve ikinciye 90 gir, her girişte hücreden çık. 0 ve 100 geçerli olmalı. Negatif veya 100 üstü not kaydedilmemeli. Yenile ve ilk dönemin silme onayını önce iptal et, sonra onayla. İkinci dönemde 90 korunmalı. İlk döneme yeniden 85,5 gir ve iki dönemi kontrol et.

## 5. Özel görüşme, veli raporu ve Excel

- [ ] Ada başlangıçta “Görüşme bekleyen” grubunda olmalı. 14 gün önceye ait öğrenci görüşmesi ekle. Grupta kalmalı. Bugüne “VELİ-ÖZEL-77” notuyla veli görüşmesi ekle. Gruptan çıkmalı. İleri tarih ve boş not kabul edilmemeli.
- [ ] Ek bir örnek görüşme oluştur, değiştir ve sil. İlk görüşme korunmalı.
- [ ] Gelişim raporunu aç. Öğretmen ekranıyla konu yüzdesini, netleri ve yazılıları karşılaştır. PDF indir ve yazdırma önizlemesini aç. **GİZLİ-ADA-42** ve **VELİ-ÖZEL-77** hiçbir veli çıktısında görünmemeli.
- [ ] Yeni bağlantı için 1 gün seç ve oluşturup kopyala. Adresin localhost ile başladığını doğrula. Gizli pencerede aç. Öğretmen girişi istemeden yalnızca Ada'nın raporu görünmeli. Adresten token bölümünü kaldırıp yenile. Geçersiz bağlantı ekranı gelmeli.
- [ ] Süreyi 7 gün seç. Seçim tek başına eski linki değiştirmemeli. Yenilemeyi onayla, yeni adresi kopyala. Eski sekmeyi yeniden yükle. Eski bağlantı açılmamalı, yenisi açılmalı. Önceden süresiz oluşturulan bağlantılar yenilenene veya kapatılana kadar süresiz kalır.
- [ ] Hızlı süre testi için yalnızca **yks-development → students → TEST Ada** belgesinin kimliğini adres çubuğundaki öğrenci kimliğiyle karşılaştır. Compass kullanmak istemiyorsan 1 günlük bağlantının süresinin dolmasını bekle. Hızlı yöntemde mevcut `reportExpiresAt` alanını Date türünü koruyarak düne çek. Başka alan değiştirme. Gizli sekmeyi yenile. Rapor geçersiz olmalı. Öğretmen sayfasını yenileyip yeni link oluştur.
- [ ] Yerelde ve Preview'da gerçek e-posta gönderimi kapalıdır. Gönderim başarılı mesajı bekleme. Bu işlem girilen veli adresini kaydedebilir. Paylaşım menüsünü açarsan göndermeden kapat.
- [ ] **Excel indir** uyarısını iptal et, sonra onayla. Dosyayı Excel veya Numbers'da aç. 10 sayfada Türkçe harfleri, netleri, 15/20 haftasını ve yazılıları kontrol et. Görüşmeler ve özel notlar bu öğretmen kopyasında bulunmalı. **Dosyayı veliye gönderme.**

## 6. İki sekme, bağlantı kesilmesi ve yetkiler

- [ ] Aynı öğrenciyi iki normal sekmede aç. İlk sekmede konu işaretle, kaydı bekle. İkincide başka konu değiştir. Çakışma uyarısı gelmeli. “Güncel verileri yükle” ile ilk sekmedeki kayıt korunmalı. İkinci değişikliği güncel sayfadan tekrar uygula.
- [ ] Chrome geliştirici araçlarında Network → Slow 3G seç. Ada'da hızlıca birkaç konu değiştir ve Bora'ya geç. Ada'nın işaretleri Bora'ya taşınmamalı. Ada'ya dön ve son durumu kontrol et.
- [ ] Deneme formunu doldur. Network → Offline seçip kaydet. Başarısız kayıt başarı gibi gösterilmemeli, form açık kalmalı. “No throttling” seçip tekrar kaydet. Yenileyince tek deneme oluşmalı. Aynı denemeyi konu işaretlerinde yap. Başarısız değişiklikleri güncel verileri yükledikten sonra yeniden gir.
- [ ] Varsa ikinci bir yetkili öğretmen hesabını ayrı tarayıcı profilinde aç. Ada'nın öğretmen detay adresi bu hesapta açılmamalı. Yönetici hesabından aktif öğrenci sayısını, Ada'nın ilerleme yüzdesini ve deneme sıralamasını kontrol et. Görüşme notları yönetici özetine çıkmamalı.

## 7. Sınıf değişikliği ve arşivleme

- [ ] Ada’nın sınıfını, açık planını, geçmiş haftasını, notlarını, görüşmelerini ve denemelerini not et.
- [ ] Sınıfı Mezun yapıp güncellemeyi önce iptal et. Sonra onayla ve yenile. Öğrenci 12. sınıfa döndürüldüğünde önceki notlar, ödevler ve denemeler durmalı.
- [ ] Excel’i tekrar indir. Özet sayfasında sınıf ve alanı kontrol et. Daha önce kapatılmış yılları olan bir örnek öğrenci varsa eski kayıtları Excel’de görebilmelisin.
- [ ] Yeni veli bağlantısı oluştur. Ada'yı arşivlemeyi önce iptal et, sonra onayla. Panelin aktif listesinde, özetlerinde ve yönetici sıralamasında Ada kaybolmalı. Öğretmen detay adresi ve veli linki yenilenince açılmamalı.
- [ ] **Arşiv → Arşivden çıkar** ile Ada'yı geri getir. Kayıtlar ve görüşmeler önceki haliyle dönmeli. Veli bağlantısı kapalı kalmalı. Eski örnek öğrenci ve Bora'nın verilerini yeniden karşılaştır.

- [ ] Geliştirme ortamında yeni ve boş bir **TEST SİLME 02** kaydı oluştur. Öğrenci detayındaki **Kalıcı sil** düğmesine bas. Yanlış adla onay düğmesi pasif olmalı. Tam adı yazıp iptal et. Tekrar açınca ad boş gelmeli. Yalnızca bu test kaydını tam adını yazarak sil. Öğretmen paneline döndüğünde öğrenci aktif listede ve arşivde görünmemeli.
- [ ] Yalnızca geliştirme ortamında boş bir **TEST SİLME 01** kaydı oluştur. Arşivle. **Kalıcı sil** onayını önce iptal et. Kayıt durmalı. Tekrar dene ve yalnızca bu örnek kaydı sil. Yenilediğinde iki listeden de kalkmalı. [İki sekmeyle kontrol](mentorapp-rehberi.md#arşivden-kalıcı-silme).

## 8. Son kontrol

- [ ] Chrome cihaz görünümünde 375 px ve 768 px genişlikte panel, görüşme, dersler, tarih seçimi, yazılılar ve raporu aç. Kaydet ve kapat düğmelerine kaydırarak erişilebilmeli. Mobil klavye kapanınca sayfa kaydırılabilmeli. PDF ve yazdırmada başlıklar kesilmemeli.
- [ ] İsteğe bağlı olarak [şifreli yedek ve yerel geri yükleme provasını](../scripts/yedekleme.md) uygula. Sadece dosya doğrulaması gerçek geri yükleme provasını tamamlamaz.
- [ ] Örnek öğrencileri arşivle. Varsa açık test raporlarını kapat. Dosyaları ve özel not içeren ekran görüntülerini paylaşma. Test edilmeyen bölümleri ayrıca işaretle.
- [ ] Otomatik kontrolleri tekrarlamak için proje kökünde Node 22.22 ile `node --test tests/*.test.mjs` ve `npx --no-install tsc --noEmit --incremental false` çalıştır.
- [ ] Değişiklikler ileride Preview'a geldiğinde turuncu şeridi ve adresi doğrula. Giriş, test kaydı, iki sekme, rapor, arşiv ve mobil akışını tekrar dene. Vercel Preview erişim koruması açıksa gizli pencerede önce Vercel yetkilendirmesi gerekebilir.

**Yayını durduracak sorunlar** arasında yanlış veritabanına kayıt, sessiz veri kaybı, farklı öğretmene erişim, özel notların rapora çıkması, süresi geçmiş bağlantının çalışması ve başka bir öğrencinin kayıtlarının değişmesi var. Böyle bir durumda test adımını, beklenen ve görülen sonucu, tarayıcıyı ve saati not et. Ekran görüntüsünde e-posta, bağlantı anahtarı ve öğrenci bilgilerini gizle.

## 9. Karne taraması ve öneriler için ek kabul testi

İlk turu anahtarsız yap. **Deneme Analizi → Karneden Tara (AI) → Örnek karneyle dene** yolunu izle. Tüm adımlar için geliştirme ortamında ayrı bir 12. sınıf sayısal örnek öğrenci kullan. Örneği kaydetmek gerçekten bu öğrencinin denemelerine kayıt ekler.

- [ ] Tarihi seç, isim belirsizliği uyarısını kontrol et. Öğrenci eşleşmesi ve belge onayları verilmeden kaydetme kapalı kalmalı. Network panelinde örnek karne için `/api/mock-exams/parse` isteği oluşmamalı.
- [ ] Türkçede 30 doğru, 6 yanlış, 4 boş ile 28,5 net görmelisin. 39 doğru girince sınır uyarısı çıkmalı. Eski değerine dön. Konuda soru sayısını 10, doğruyu 7, yanlışı 6 yap. Tutarsızlık düzelmeden kaydedememelisin.
- [ ] Ders ekleyerek Fen Bilimleri 20 doğru, Fizik 7, Kimya 7, Biyoloji 6 doğru gir. Toplam 48,5 net olmalı. Fizik doğru sayısını 6 yapınca çelişki uyarısı gelmeli. Tekrar 7 yap.
- [ ] Bir konu daha ekle. Geometri dersinde “Çemberde Açı” yaz. “Doğruda Açı” seçilmemeli. Müfredat aramasından bir eşleşme seç, ardından özgün adı kullan. Yanlış ve boş filtreleri kaydedilecek satırları silmemeli.
- [ ] İki eksik konudan yalnız birine ödev ver. Yenile. Denemede ikisi de kalmalı, planda yalnız seçili konu bulunmalı. Aynı ad, tür ve tarihle tekrar kaydetmeyi dene. İkinci kayıt engellenmeli.
- [ ] Ayrı bir TYT'de Tarih 5/5 ve Türkçe 20/40 gir. Kalan 20 Türkçe sorusunu boş olarak işaretle. Tek denemeli örnek öğrencide en düşük doğru oranı Türkçe olmalı. Araya AYT ekle. TYT filtresindeki ortalama ve grafiğe AYT karışmamalı.
- [ ] Aynı konuyu iki farklı tarihli TYT'ye ekle. Birinde yanlış, diğerinde boş bırak. “Konu analizi ve program önerisi” bölümünde yanlış ve boş ayrı görünmeli. Öneri hedefini değiştir. Onayı iptal edince plana eklenmemeli. Onaylayınca bir kez eklenmeli.
- [ ] Ödev kapanışından önce ve sonra aynı tür ve konu için birer sınav varsa doğru oranlarını karşılaştır. Kapanış günündeki denemeler dışarıda tutulur. Sonraki ölçüm henüz yoksa “ölçüm yok” yazmalı.
- [ ] Değerlendirme taslağını düzenle. Kaydetmeden veliye görünmemeli. Kaydedince aktif bağlantıda ve PDF'de görünmeli. Özel görüşmeler görünmemeli. Boş kaydedince kaldırılmalı.
- [ ] Yönetici panelinde aynı tarih ve türde farklı isimli sınavları ayrı seçebilmelisin. Aynı adlı sınavda eşit netler aynı sırayı almalı. Haftalık çözülen ve hedef sayıları öğretmen ekranına uymalı.

### İsteğe bağlı gerçek tarama

[AI Studio](https://aistudio.google.com/) üzerinden anahtarın bağlı olduğu projede **Free Tier** yazdığını kontrol et. Ücretli projeyle deneme. Uygulama hesap planını doğrulayamaz. Ücretsiz katmanda belge içeriği ürün geliştirmede kullanılabilir. Gerçek öğrenci bilgileri içermeyen, tamamen örnek bir belge kullan. Gerçek taramada her dosya bir Gemini isteği kullanır. Gönderilmiş bir isteği iptal etmek kotayı geri getirmeyebilir.

- [ ] Öğretmen panelinde toplu tarama düğmesi görünmemeli. Örnek öğrenciyi açıp **Deneme Analizi → Karneden Tara (AI)** bölümüne gir. Tek bir PDF, JPG veya PNG seç. Dosya en fazla 4 MB olmalı. Seçim tek başına tarama başlatmamalı.
- [ ] **Dosyayı kaldır** düğmesini dene. Tekrar seç, ücretsiz proje anahtarını gir ve onay ver. **Bu karneyi tara** düğmesine bir kez bas.
- [ ] Açık öğrencinin adını, dersleri ve konuları kontrol et. İsim belirsizse onay vermeden kaydedememelisin. Yanlış öğrenciye ait belgeyi kaydetme.
- [ ] Ödev seçip doğrulamayı tamamla. **Kaydet** sonrasında yalnızca bu öğrencinin denemelerine ve haftalık planına ilgili kayıtlar eklenmeli.
- [ ] Kota veya anahtar hatasında başka modele geçilmemeli. Tarama penceresini kapatıp açınca API anahtarı boş olmalı. Bu testte gerçek hata üretmek için kotayı tüketme.

## Bildirimler ve onaylar

- [ ] Deneme eklerken dersin soru sınırını aş. Ekranda kısa bir hata bildirimi görünmeli. Önceki geçerli değer korunmalı.
- [ ] Veri girdiğin denemenin türünü değiştir. Uygulama içindeki onay penceresinde **İptal** seç. Sonuçlar korunmalı. Tekrar dene ve **Esc** tuşuna bas. Yalnızca onay penceresi kapanmalı.
- [ ] Örnek öğrencide bir dersin dönem notlarını silmeyi önce iptal et. Notlar yerinde kalmalı. Tekrar dene ve **Sil** ile onayla. Yalnızca seçilen dönem ve ders etkilenmeli.
