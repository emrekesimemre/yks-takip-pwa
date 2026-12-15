# MentorApp | Yenilikler, düzeltmeler ve adım adım deneme rehberi

Bu rehberle bir öğretmenin haftasını baştan sona deneyebilirsin. Önce hayalî öğrenciler oluşturacak, sonra ödev verecek, deneme sonuçlarını inceleyecek ve bir velinin ne göreceğini kontrol edeceksin. Son olarak sınıf değişikliğini ve arşivlemeyi kontrol edeceksin.

**İlk turda Gemini anahtarı, gerçek öğrenci karnesi veya ücretli bir hizmet gerekmiyor.** Örnek karne yalnızca yerel geliştirme sürümünde bulunur. Gerçek tarama ayrı ve isteğe bağlı bir bölümde.

## Yerel geliştirmede iki öğretmenle hızlı deneme

Node 22.15 veya üzeriyle proje kökünde çalış. `.env.local` içinde geliştirme veritabanı ve `ENABLE_DEV_LOGIN=true` ayarlı olmalı. Bu hesaplar şifresizdir. Sunucuyu yalnızca kendi bilgisayarında aç.

1. `npm run seed:dev` ile test hesaplarını ve altı öğrenciyi ekle. Tekrar çalıştırmak mevcut kayıtları sıfırlamaz.
2. `npm run dev -- --hostname 127.0.0.1 --port 3000` ile sunucuyu başlat. Android için [mobil kurulum adımlarını](../mobile/README.md) izle.
3. [Giriş ekranında](http://localhost:3000) **Geliştirici Modu** bölümünden A ile gir. Deniz, Ece ve Can'ın programlarını ve denemelerini incele. Çıkış yapıp B ile gir. Ada, Mert ve Duru'yu görmelisin.
4. Örnek planları değiştirmeden önce ikinci terminalde `node tests/dev-teachers.mjs` çalıştır. Test iki oturum açar ve karşılıklı öğrenci okuma ve güncelleme isteklerinin reddedildiğini kontrol eder.
5. Kapatmak için `ENABLE_DEV_LOGIN=false` yap ve sunucuyu yeniden başlat.

## Faz 2.1 mobil kontrolleri

1. **Öğrenciler** bölümünden bir öğrenciye gir. Alt menüde Öğrenciler seçili kalmalı. Genel konu yüzdesi ve haftalık soru hedefi ayrı görünmeli. 120 soru hedefi ve 80 çözüm için haftalık oran %67, kalan 40 sorudur.
2. **Denemeler → Yeni Deneme Ekle → TYT → Hızlı giriş** bölümünde doğru, yanlış ve boş sayılarını Türkçe için 30/8/2, Matematik için 25/10/5, Sosyal için 15/4/1 ve Fen için 12/6/2 gir. Toplam 75 net olmalı. Fen boşunu 1 yapınca eksik soru uyarısı çıkmalı.
3. **Detaylı giriş** seçeneğinde önce iptal et ve sayıların korunduğunu kontrol et. Sonra geçişi onayla. Türkçe ve Matematik korunmalı. Alt dersleri girip hızlı görünüme dönünce Sosyal ve Fen otomatik toplanmalı. Alt dersleri değiştirmek için detaylı görünüme dön.
4. **Deneme Karnesi (PDF)** ekranında ders, net ve doğru/yanlış/boş bilgileri yatay kaydırma olmadan görünmeli. Kapatınca alt menü geri gelmeli.
5. **Haftalık Program → PDF / Yazdır** ile önizlemeyi aç. Android’de **PDF kaydet**, **Paylaş** ve **Yazdır** seçeneklerini ayrı ayrı dene. Test için kaydetmeden, paylaşmadan ve yazdırmadan geri dönmen yeterli.

## Nereden başlayayım?

| Amacın | İzleyeceğin yol |
|---|---|
| Sadece yenilikleri öğrenmek | Önce aşağıdaki iki tabloyu oku. |
| İlk kez kullanmak | 1–3. bölümleri sırayla yap. Ardından 6. bölümde hazır karneyi dene. |
| Yayın öncesi kontrol etmek | 1–13. bölümleri sırayla ilerlet. 14. bölümde gerçek taramayı ayrıca değerlendir. |
| Bir sorun bildirmek | En sondaki kısa formu doldur. |

Her bölümdeki **Beklenen sonuç** satırını ekranda gördüğünle karşılaştır. Sonuç doğruysa o bölümün kutusunu işaretle. Dosyayı metin olarak açtıysan `[ ]` yerine `[x]` yazabilirsin. Deneyemediğin bölümü boş bırak ve yanına nedenini yaz.

## Öğretmen için neler eklendi?

| Özellik | Hangi ihtiyacı karşılıyor? | Nerede denenir? |
|---|---|---|
| Haftalık özet | Programı olmayan veya görüşme bekleyen öğrencileri tek tek dosya açmadan bulursun. | 3, 4 |
| Öğrenciye özel dersler ve bitirme tarihi | Her öğrencinin ilerlemesini kendi derslerine ve takvimine göre takip edersin. | 2 |
| Hedef, çözülen ve hafta geçmişi | Verdiğin ödevle öğrencinin yaptığı çalışmayı karşılaştırır, önceki haftaları Excel’de inceleyebilirsin. | 3 |
| Öğrenci ve veli görüşmeleri | Kiminle, ne zaman, ne konuştuğunu hatırlarsın. Bu notlar veli raporunda görünmez. | 4 |
| Karne kontrol ekranı | Okunan dersleri, sayıları ve konu eşleşmelerini kaydetmeden düzeltebilirsin. | 6, 14 |
| Tekrarlayan eksikler ve ödev önerisi | Yanlış ile boşu ayrı görür, kaç soru vereceğine kendin karar verirsin. | 7 |
| Ödev öncesi ve sonrası karşılaştırma | Aynı konudaki sonraki ölçümün nasıl değiştiğini görürsün. | 7 |
| Öğretmen değerlendirmesi | Hazır taslağı kendi sözlerinle düzenler, paylaşmak istediğin metni veli raporuna eklersin. | 8 |
| Süreli veli bağlantısı | Bir raporun ne kadar süre açılacağını belirler, eski bağlantıyı yenileyerek kapatırsın. | 8 |
| Öğretmen için Excel | Bir öğrencinin çalışmalarını, yazılılarını ve görüşmelerini tek dosyada toplarsın. | 9, 12 |
| Arşiv ve geri getirme | Takibini bıraktığın öğrenciyi listeden kaldırır, gerektiğinde geri getirirsin. | 12 |
| Tekli karne tarama | Öğrencinin dosyasından bir karne seçer, sonuçları kontrol edip kaydedersin. | 14 |
| Şifreli yedekleme aracı | İstenirse uygulama kayıtlarının ayrı bir kopyası alınabilir ve geri yükleme provası yapılabilir. | 13 |

## Hangi hatalar düzeltildi?

| Önceden ne ters gidebiliyordu? | Şimdi ne görmelisin? |
|---|---|
| Peş peşe yapılan seçimler birbirinin üzerine yazılabiliyordu. | Kayıtlar sırayla gönderilir. Hata olursa uyarı çıkar. |
| Eski bir sekme daha güncel kaydı ezebiliyordu. | İkinci sekme güncel verileri yüklemeni ister. |
| Plandan çıkarılan konunun hedefi toplamda kalabiliyordu. | Ekran ve yazdırma önizlemesi seçili konuların hedeflerini kullanır. |
| Bir dönemin yazılılarını temizlerken diğer dönem etkilenebiliyordu. | Silme onayı seçili dönemi belirtir, diğer dönem korunur. |
| Tarihten 5/5 yapan öğrenci, Türkçeden 20/40 yaptığı hâlde tarihte daha zayıf görünebiliyordu. | Dersler doğru yüzdesiyle karşılaştırılır. Bu örnekte düşük oran Türkçededir. |
| TYT ve AYT netleri aynı ortalamaya girebiliyordu. | Öğretmen ekranında ortalama ve grafik aynı sınav türünü kullanır. |
| Fen Bilimleri toplamıyla fizik, kimya ve biyoloji tekrar sayılabiliyordu. | Eşit toplam bir kez sayılır. Uyuşmazlıkta düzeltme istenir. |
| 40 soruluk derse 49 cevap veya 10 soruluk konuya 13 cevap girilebiliyordu. | Tutarsız sonuç kaydedilemez. |
| Yanlış öğrenciye karne eklenebiliyor veya aynı deneme iki kez kaydedilebiliyordu. | İsim belirsizse onay istenir. Aynı tarih ve türde aynı ad veya aynı ders sonuçları tekrar kaydı engeller. |
| Benzer kelimeler yüzünden konu başka derse bağlanabiliyordu. | Güvenilir bir eşleşme yoksa özgün isim korunur. Öğretmen eşleşmeyi seçebilir. |
| Plana alınmayan konular analizden de çıkabiliyordu. | Kaydedilen konu satırları korunur. Ödev seçimi ayrıca yapılır. |
| Boş AI yanıtı başarılı görünebiliyor, hata sonrası başka modeller tekrar denenebiliyordu. | Eksik yanıt hata verir. Yeni bir taramayı öğretmen başlatır. |
| Aynı gün yapılan farklı sınavlar yönetici sıralamasında karışabiliyordu. | Tarih, tür ve sınav adı birlikte kullanılır. |
| Yönetici ekranı yüklenirken hata oluşabiliyordu. | Genel durum yüklenir, öğretmen grupları açılıp kapanır. |
| Başka sekmede veli adresi değiştiğinde rapor yanlış adrese gidebilirdi. | Eski verilerle gönderim isteği durdurulur ve yeniden kontrol istenir. |

---

## 1. Güvenli başlangıç ve örnek öğrenciler

> **En önemli ayrım** — Bu projede Compass’ta görünen `test` adlı veritabanı canlı kullanım için ayrılmıştır. Denemeleri yalnızca `yks-development` üzerinde yap. Gerçek öğrenci bilgisi girme. Canlı siteyi kapat.

### Uygulamayı açan kişi için

Uygulama bilgisayarında zaten açık ve doğru ortam kontrol edildiyse doğrudan “Öğretmen için” kısmına geç.

1. Projeyi VS Code’da aç. Üst menüden **Terminal → New Terminal** seç. Altta açılan alana komutları birer birer yazıp Enter’a bas.
2. `git branch --show-current` yaz. Sonuç **development** olmalı. Farklıysa burada dur.
3. Proje klasöründeki `.env.local` dosyasını aç. `MONGODB_URI` satırında kullanıcı **yks_development_user**, veritabanı **/yks-development** olmalı. `NEXTAUTH_URL` değeri **http://localhost:3000** olmalı. Parolayı kopyalama veya ekran görüntüsüne alma.
4. Daha önce uygulamayı başlattığın terminal çalışıyorsa o terminalde **Ctrl+C** ile durdur. Ardından `npm run dev` yaz. Terminali açık bırak.
5. Tarayıcıda [MentorApp’ı bu bilgisayarda aç](http://localhost:3000). Adres çubuğundaki `localhost` uygulamanın kendi bilgisayarında çalıştığını gösterir. Veritabanı bağlantısını ayrıca kontrol etmek bu yüzden önemlidir.

### Öğretmen için

1. Google hesabınla giriş yap. **Öğretmen Paneli** düğmesine bas. Girişten sonra adresin hâlâ `localhost:3000` ile başladığını kontrol et.
2. **Yeni Öğrenci Ekle** düğmesine bas. Önce adı boş bırakıp kaydetmeyi dene. Boş öğrenci oluşmamalı.
3. Aşağıdaki tablodan yalnızca ilk öğrenciyi ekle. Adı ve hedefi yaz, sınıf ve alanı seç. Not alanına `GİZLİ-ADA-42` yaz. **Kaydet** düğmesine bas. Veli e-postasını boş bırakabilirsin.
4. MongoDB Compass’ta **yks-development → students** bölümünü aç. Üstteki filtre kutusuna `{"name":"TEST Ada"}` yaz ve **Find** düğmesine bas. Yeni kayıt burada görünmeli. **Görünmüyorsa diğer öğrencileri ekleme.**
5. Aynı şekilde diğer iki öğrenciyi oluştur. Aynı isimler önceki testten kalmışsa yeni isimlere ortak bir ek koy. Örneğin `TEST Ada 2`. Eski kayıtları kullanma.

| Öğrenci | Sınıf ve alan | Hedef | Ne için kullanacağız? |
|---|---|---|---|
| TEST Ada | 12. sınıf, Sayısal | Tıp | Ödev, görüşme, yazılı, rapor ve arşivleme |
| TEST Bora | 10. sınıf | Dil öğrenmek | Boş plan, farklı sınıf ve kayıtların karışmaması |
| TEST Deniz | 12. sınıf, Sayısal | Mühendislik | Karne okuma ve ödev önerileri |

- [ ] **Beklenen sonuç** — Üç öğrenci ayrı kartlarda görünür. Ada’nın bilgileri Bora ve Deniz’e taşınmaz. Sayfayı yenilediğinde üç kayıt da kalır.

**Küçük ipucu** — Sayfayı yenilemek için Mac’te **⌘+R**, Windows’ta **Ctrl+R** kullan. Sayı yazdıktan sonra kutunun dışına tıkla. “Kaydediliyor…” yazısı varken bekle. “Kaydedildi” göründükten sonra yenile.

## 2. Dersler, hedef tarihi ve konu ilerlemesi

**Neden deniyoruz?** Bir öğrencinin alanı veya hedefi değiştiğinde daha önce yaptığı çalışmalar kaybolmamalı.

1. Ada’nın kartından **Detayları Gör → Genel İlerleme** bölümünü aç.
2. TYT Türkçe’den beş konu işaretle. İlk konunun adını not et. O konunun çözülen soru kutusuna **12** yaz. Kaydı bekle ve yenile.
3. **Dersler ve hedef** bölümünde TYT Türkçe’nin işaretini kaldır. Diğer dersler seçili kalsın. **Kaydet** düğmesine bas.
4. Genel İlerleme’yi ve **Gelişim Raporu (PDF)** ekranını aç. Türkçe seçili dersler arasında olmamalı. Raporu kapat, Türkçeyi tekrar seç ve kaydet.
5. Aynı bölümde **Konu bitirme tarihi** olarak dünü seç. Kaydet ve **Haftalık Plan** bölümüne geç. Geçmiş tarih uyarısını görmelisin. Ardından **Otomatik tarihe dön → Kaydet** ile eski ayara dön.
6. Öğrenci bilgilerini düzenle. Alanı önce **Dil**, ardından tekrar **Sayısal** yap. Her değişikliği **Güncelle** ile kaydet. Dilde YDT görünmeli. Sınıf veya alan değişince özel ders seçimi varsayılana döner.

- [ ] **Beklenen sonuç** — Türkçeyi geri eklediğinde beş işaret ve 12 soru durur. Sayısala dönünce önceki çalışma görünür. Bora’nın dosyasında Ada’nın işaretleri yoktur.

## 3. Ödev ver, takip et ve haftayı sıfırla

**Neden deniyoruz?** “Kaç soru verdim?” ve “Öğrenci kaçını çözdü?” ayrı sorulardır. Çözülen sayısını yalnızca bir kez gir. Genel toplam aynı anda güncellenir.

1. Ada’nın **Haftalık Plan** sekmesini aç. Aynı dersten henüz tamamlanmamış iki konunun kutusunu işaretle.
2. Birinci konuya **20**, ikinciye **30** hedef gir. Üstteki hedef toplamı **50** olmalı.
3. İkinci konunun işaretini kaldır. **Genel İlerleme** bölümüne geç. Yalnızca ilk konunun satırında **20** hedefi görünmeli. Aynı satırdaki **Bu hafta çözülen** kutusuna **15** yaz. Kaydı bekleyip yenile. Aynı satırda hedef **20**, çözülen **15** olmalı.
4. **Haftalık Plan** sekmesinde hedefi **30** yap. İlerleme’de hedef **30**, çözülen **15** olmalı. Hedefi tekrar **20** yap. **PDF / Yazdır** düğmesine bas. Önizlemede yalnız ilk konu ve toplam 20 hedef görünmeli. Yazıcıya göndermeden iptal et.
5. Öğretmen paneline dön. Ada’nın kartında **15 çözülen**, **20 hedef** ve **%75** görünmeli. Üstteki genel ilerleme yüzdesi konuların tamamlanma oranıdır. **Plansız** kartına bas. Bora listede olmalı. Planı olan Ada görünmemeli.
6. **Aktif öğrenci** kartına bas. Ada’yı açıp **Genel İlerleme** bölümünde hedefin **20**, çözülen sayısının **15** olduğunu kontrol et.
7. **Haftalık Plan** bölümünün en altındaki **Öğretmen Notu** alanına “Paragraf sorularında süre tut.” yaz. Kutunun dışına tıkla, **Kaydedildi** yazısını bekle ve sayfayı yenile. Notu tekrar görmelisin. **PDF / Yazdır** önizlemesinde not konuların altında görünmeli. Önizlemeyi kapat.
   - **Haftayı Sıfırla** düğmesine bas. Önce iptal et. Plan ve not yerinde kalmalı. Tekrar basıp bu kez onayla. Not silinmeli.
8. Sayfayı yenile. Yeni plan boş olmalı. Önceki haftalar bu ekranda listelenmemeli. **Excel indir** ile öğretmen kopyasını aç. **Haftalar** sayfasında hedef 20, çözülen 15 olmalı.
9. Yeni haftaya daha önce hiç soru çözülmemiş farklı bir konu ekle. **Genel İlerleme** bölümünde **Bu hafta çözülen** alanına **25** yaz. Kaydı bekle.
10. **Haftalık Plan** bölümünde bu konunun işaretini kaldır. **Genel İlerleme** bölümünden aynı konunun genel toplamını **20** yap. Kaydı bekleyip sayfayı yenile.
11. Aynı konuyu plana tekrar ekle. **Bu hafta çözülen** ve **Genel toplam** değerlerinin ikisi de **20** olmalı. Bu hafta çözülene **26** yaz. Kaydı bekleyip yenilediğinde iki değer de **26** olmalı.

- [ ] **Beklenen sonuç** — Excel’de yalnız bir adet 15/20 haftası bulunur. Yeni hafta geçmişi değiştirmez. Genel İlerleme’deki 12 soru da korunur.

### Konu satırında hedefi kontrol et

1. Boş bir örnek haftada **TYT → Türkçe → Paragrafta Anlatım Teknikleri** konusunu seç. Hedefe **23** yaz ve kutudan çık. Kaydı bekle.
2. **Genel İlerleme** sekmesinde üstte ödev özeti olmamalı. Türkçe dersinin ilgili konu satırında **23** hedefini görmelisin.
3. Konu satırında **Bu hafta çözülen** alanına **15** gir. **Genel toplam** önceki haftalara göre 15 artmalı. 15’i 16 yapınca toplam yalnızca 1 artmalı.
4. Kaydı bekleyip sayfayı yenile. Konu satırında hedefin 23, çözülenin 16 olduğunu kontrol et.

## 4. Özel görüşme notları

1. Panelde **Görüşme bekleyen** kartını aç. Ada’nın kartında **Son görüşme · Kayıt yok** görünmeli.
2. Ada’yı aç. **Görüşmeler** bölümünde 14 gün önceki tarihi ve **Öğrenci** seçeneğini seç. “Program konuşuldu” yazıp **Görüşme ekle** düğmesine bas. Panele geri dön. Ada hâlâ hatırlatma listesinde olmalı ve kartında **14 gün önce** yazmalı.
3. Bugünün tarihiyle **Veli** görüşmesi ekle. Nota `VELİ-ÖZEL-77` yaz. Ada hatırlatma listesinden çıkmalı. **Aktif öğrenci** kartına dön. Son görüşmede **Bugün** ve bugünün tarihi görünmeli. Notun içeriği kartta görünmemeli.
4. Son notu düzenleyip güncelle. Sonra metni tekrar `VELİ-ÖZEL-77` yapıp kaydet. Silmeyi denemek için üçüncü bir örnek görüşme ekle ve yalnızca onu sil.
5. İleri tarihli veya boş bir görüşme eklemeyi dene. Uygulama buna izin vermemeli.

- [ ] **Beklenen sonuç** — İki görüşme görünür. Bugünkü not yine `VELİ-ÖZEL-77` olmuştur. Bu ifadeyi 8. bölümde veli raporunda arayacaksın.

## 5. Elle deneme ekleme, net hesabı ve sınav filtreleri

**Net nasıl hesaplanır?** Dört yanlış bir doğruyu götürür. Örneğin 20 doğru ve 4 yanlış, 19 net eder. Boşlar neti düşürmez.

1. Ada’da **Deneme Analizi → Yeni Deneme Ekle → Ders Netleri** yolunu izle.
2. Türü **TYT** seç. İlk satırdaki denemeyi gir ve kaydet. Türkçe ve Tarih dışındaki dersleri sıfır bırak.
3. İlk denemeden sonra **En düşük doğru oranı** kartına bak. Tarihte 5 sorunun 5’i, Türkçede 40 sorunun 20’si doğru. Düşük oran **Türkçe, %50** olmalı.
4. Aynı adımlarla ikinci satırı ayrı bir deneme olarak ekle.

| Ad | Tarih | Türkçe doğru / yanlış / boş | Tarih doğru / yanlış / boş | Toplam net |
|---|---|---|---|---|
| Ada TYT 1 | Dünden önceki gün | 20 / 4 / 16 | 5 / 0 / 0 | 19 + 5 = **24** |
| Ada TYT 2 | Dün | 16 / 4 / 20 | 5 / 0 / 0 | 15 + 5 = **20** |

5. **Deneme Analizi** sekmesinde TYT filtresini seç. Ada’nın iki denemesini ve netlerini tablodaki değerlerle karşılaştır. İlk denemede fark görünmemeli. İkincide **-4 net** yazmalı.
6. İkinci denemede **Düzenle** seç. Önce boşu 12’ye indir, ardından doğruyu 24 yap. **Güncelle** ile kaydet. Toplam 28 net olur. Fark **+4 net**, TYT ortalaması 26 olmalı.
7. İkinci sınavı tekrar düzenle. Türkçe doğru sayısını 16, boş sayısını 20 yapıp kaydet. Toplam 20 net olmalı. Silme düğmesine basıp **İptal** seç. İki kayıt da görünmeli.
8. Bugüne **Ada AYT 1** adında bir AYT ekle. Matematiğe 10 doğru ve 30 boş gir. **Tümü** seçiliyken ilk AYT için net farkı görünmemeli. **TYT** filtresine bas. AYT görünmemeli.

- [ ] **Beklenen sonuç** — TYT filtresinde iki sonuç, 24 ve 20 net, ortalama **22** görünür. AYT seçilince ayrı grafik ve 10 net görünür.

## 6. Hazır karneyle AI ekranını ücretsiz dene

**Bu tur neyi test eder?** Ekrana gelen bilgileri kontrol etmeyi, hatayı düzeltmeyi ve ödev seçmeyi denersin. Gerçek PDF okuma kalitesini ölçmek için 14. bölümde ayrıca dosya taramak gerekir.

1. **Deniz → Deneme Analizi → Karneden Tara (AI) → Örnek karneyle dene** yolunu izle. Anahtar yazma, dosya seçme.
2. Hazır örnekte öğrenci adı ve tarih boştur. Deniz’in seçili olduğunu kontrol et. İsim belirsizliği uyarısını oku. Tarih olarak **dünü** seç. Adı **Örnek TYT** olarak bırak.
3. Türkçe satırında 30 doğru, 6 yanlış, 4 boş görmelisin. Net **28,5** olmalı. Aşağıdaki hataları **tek tek** dene. Her satırın sonunda doğru değere dön.

| Bilerek neyi değiştireceksin? | Ne olmalı? | Nasıl düzelteceksin? |
|---|---|---|
| Türkçedeki doğru sayısını 39 yap. | 39 + 6 + 4 = 49 cevap olur. 40 soruluk derste kayıt engellenir. | Doğruyu 30 yap. |
| Sözcükte Anlam satırını 10 soru, 7 doğru, 6 yanlış, 0 boş yap. | 13 cevap 10 soruya sığmaz. Uyarı çıkar. | 4 soru, 2 doğru, 1 yanlış, 1 boş gir. |
| **+ Ders** ile Fen Bilimleri 20, Fizik 7, Kimya 7, Biyoloji 6 doğru ekle. Bu dört satırda yanlış ve boş sıfır olsun. | Fen yalnız bir kez sayılır. Türkçeyle birlikte toplam **48,5** olur. | Fizik doğrusunu 6 yapınca uyuşmazlık çıkmalı. 7’ye geri getir. |

4. **+ Konu** düğmesine bas. Ders olarak **Geometri**, konu olarak **Çemberde Açı** yaz. 1 soru, 0 doğru, 1 yanlış, 0 boş gir. Kendiliğinden “Doğruda Açı” seçilmemeli.
5. **Müfredatta ara ve listeden seç** alanından bir konu seç. Eşleşme adının değiştiğini gör. Sonra **Özgün adı kullan** düğmesine bas. Çemberde Açı adı korunmalı.
6. **Yalnızca Çemberde Açı** satırında **Ödev ver** kutusunu işaretle. Sözcükte Anlam seçilmesin. İsim kontrolünü ve “Ders ve konu sayılarını belgeyle karşılaştırdım” kutusunu onayla. **Kaydet · 1 ödev** düğmesine bas. Örnek karne kısmi olduğu için **Eksik kaydet** seçeneğini onayla.
7. Yenile. Kaydettiğin denemeyi açıp konularına bak. Ardından **Haftalık Plan** bölümüne geç.
8. Aynı hazır karneyi tekrar aç. Aynı tarih ve adı kullan. Tekrar kayıt uyarısını görüp pencereyi kapat. Kaydetmeden kapatma sorusu çıkarsa onayla.

- [ ] **Beklenen sonuç** — Bir deneme ve iki konu kaydı vardır. Yalnız Çemberde Açı ödev olarak görünür. Seçmediğin Sözcükte Anlam analizde kalır.

### Ek konuların soru sayısını kontrol et

1. Deniz’in **Genel İlerleme → Ek konular** bölümünde Çemberde Açı için **25** soru gir. Kaydı bekle ve sayfayı yenile.
2. **Deneme Analizi → Konu analizi ve program önerisi** bölümünde bu konuda “Çalışma kaydı yok” yazmamalı.
3. Gelişim raporunu aç. **Ek konular** satırında 25 soru görünmeli. Başka soru girmediysen toplam da 25 olmalı.
4. **Excel indir** ile dosyayı aç. Konu adı ve 25 soru hem konu listesinde hem haftalık kayıtta olmalı. Noktalı adları denemek için 6. bölümdeki örneği ayrı bir test öğrencisiyle tekrarlarken konuya **2. derece** yaz ve **Özgün adı kullan** seç. Excel’de **2%2E derece** yazmamalı.

## 7. Hangi konu tekrar ediyor? Verilen ödevden sonra ne değişti?

Bu bölümde Deniz’in bir önceki denemesini kullanacağız. **Sözcükte Anlam** konusunda ilk ölçüm 4 soruda 2 doğru, yani %50 idi.

1. **Deniz → Deneme Analizi → Konu analizi ve program önerisi** satırını genişlet. Gerekirse **TYT** filtresini seç.
2. Sözcükte Anlam satırında **1 yanlış, 1 boş** görmelisin. Öneri kutusunu işaretle. Hedef sayısını **30** yap.
3. **Seçilenleri plana ekle** düğmesine basıp önce iptal et. Haftalık planda bu konu oluşmamalı. Tekrar seç, hedefi 30 yap ve bu kez onayla.
4. **Genel İlerleme → Türkçe** kartında Sözcükte Anlam için **Bu hafta çözülen** alanına **24** gir. Kaydı bekle ve **Haftalık Plan → Haftayı Sıfırla** düğmesine bas. Kapanış tarihi bugün olur.
5. Öneri ekranına dön. Sonraki sınav yapılmadığı için **Sonra** kısmında “ölçüm yok” yazmalı.
6. Kapanıştan sonraki gün **Yeni Deneme Ekle** ile **Deniz TYT 2** adında yeni bir TYT oluştur. Tek oturumda test ediyorsan bu adımı ertesi güne bırak. Bugünün tarihiyle girilen sınav karşılaştırmaya dahil edilmez.
7. **Ders Netleri** sekmesinde Türkçe için **32 doğru, 4 yanlış, 4 boş** gir. **Konu Analizi** sekmesinde **Türkçe → Sözcükte Anlam** seç. 3 doğru, 0 yanlış, 1 boş gir. **Listeye Ekle** ve ardından **Kaydet** düğmelerine bas.
8. Konu önerisini tekrar aç ve aşağıdaki sonuçları karşılaştır.

| Kontrol | Beklenen |
|---|---|
| Eksik görülen deneme sayısı | 2/2 |
| Yanlış ve boş toplamı | 1 yanlış, 2 boş |
| Kapanan ödev | 24/30 soru |
| Önceki ve sonraki doğru oranı | %50 → %75 |
| Değişim | +25 yüzde puanı |

- [ ] **Beklenen sonuç** — Sonuçlar tabloyla uyumlu. İkinci sınavı ertesi güne bıraktıysan bu kutuyu henüz işaretleme.

**Nasıl yorumlanır?** Sistem aynı türdeki son beş denemeyi inceler. Bir konuda sonuç girilmemişse onu yanlış saymaz. “Çalışma kaydı yok” ifadesi uygulamada çalışma bulunmadığını anlatır. Öğrenci başka yerde çalışmış olabilir. Sınav zorluğu da sonucu etkilediğinden artışın tek sebebinin ödev olduğunu varsayma.

## 8. Veli ne görecek? Öğretmene özel ne kalacak?

**Bu bölümde Ada’ya dön.** Üç farklı metnin kimlere göründüğünü özellikle kontrol edeceğiz.

| Yazdığın yer | Deneme metni | Veli raporunda görünmeli mi? |
|---|---|---|
| Öğrenci profilindeki not | `GİZLİ-ADA-42` | Hayır |
| Görüşmeler | `VELİ-ÖZEL-77` | Hayır |
| Veli raporuna kaydedilen değerlendirme | `PAYLAŞ-ADA-10` | Evet |

1. **Deneme Analizi → TYT → Konu analizi ve program önerisi** bölümünü aç. Taslağı oku. Gerekirse **Taslağı yenile** ile yeniden oluştur. Taslak en son üç sınavın netlerini kullanabilir.
2. Metni “PAYLAŞ-ADA-10 — Bu hafta Türkçe tekrarı yapalım.” olarak değiştir. Kaydetmeden **Gelişim Raporu (PDF)** ekranına bak. Yeni cümle görünmemeli.
3. Raporu kapat. Gerekirse cümleyi yeniden yaz. **Veli raporuna kaydet** düğmesine bas ve onayla. Bu işlem aktif veli bağlantısındaki metni de değiştirir.
4. **Gelişim Raporu (PDF)** ekranını tekrar aç. **PDF İndir** ile dosyayı aç. Tablodaki üç ifadeyi kontrol et. Öğretmenin özel notları görünmemeli.
5. **Yeni bağlantı süresi** alanında **1 gün** seç. **Link Oluştur ve Kopyala** düğmesine bas.
6. Chrome’da sağ üstteki üç noktadan **Yeni gizli pencere** aç. Kopyalanan adresi aynı bilgisayarda adres çubuğuna yapıştırıp Enter’a bas. Böylece öğretmen oturumun olmadan velinin ekranını görürsün. Bu pencereyi açık bırak.
7. Öğretmen ekranında süreyi **7 gün** yap. Seçim tek başına eski bağlantıyı kapatmaz. **Bağlantıyı Yenile** düğmesine basıp onayla. **Linki Kopyala** ile yeni adresi al.
8. Gizli penceredeki eski sayfayı yenile. “Rapor Bağlantısı Geçersiz” görünmeli. Yeni adresi ayrı sekmede aç. Rapor görünmeli. Adresteki `?token=` ile başlayan kısmı silip tekrar açınca rapor görünmemeli.
9. Öğretmen ekranına dön. Değerlendirmeyi tamamen silip **Veli raporuna kaydet** ile onayla. Yeni bağlantıyı yenile. Paylaşım metni kalkmalı.
10. Sürenin kendiliğinden dolmasını da denemek için ayrı bir 1 günlük bağlantı oluştur. Ekrandaki son geçerlilik zamanını not et. O saat geçince sayfayı yenile. Bu kontrolü ertesi güne bırakabilirsin. Arşivleme de bağlantıyı kapattığından süre testini arşivlemeden önce tamamla veya farklı bir örnek öğrenci kullan.

- [ ] **Beklenen sonuç** — Yalnızca bilerek paylaştığın metin görünür. Yenilenmiş bağlantının eskisi ve anahtarsız adres açılmaz.
- [ ] **Ayrı süre kontrolü** — Son geçerlilik zamanı geçen bağlantı açılmaz.

**Önemli:** Yereldeki rapor adresini gerçek veliye gönderme. E-posta gönderimi yerel ortamda ve Preview’da kapalıdır. PDF indirilebilir. Paylaşım menüsünü denersen kimseye göndermeden kapat. Önceden indirilmiş bir PDF, bağlantı yenilendiğinde geri alınamaz.

## 9. Okul notları ve Excel

1. **Ada → Okul Notları** bölümünde **Ekstra ders adı** alanına “Robotik” yazıp **Ekle** düğmesine bas.
2. Birinci dönemin ilk yazılısına **85,5**, ikinci dönemin ilk yazılısına **90** gir. Tarayıcı virgül kabul etmiyorsa **85.5** yaz. Kutunun dışına tıkla ve yenile.
3. Başka bir boş kutuda **101** dene. Kutudan çıkınca uyarı görünmeli, geçersiz not kaydedilmemeli.
4. Birinci döneme dön. Robotik satırındaki silme düğmesine bas. Önce iptal et, sonra tekrar basıp onayla. İkinci dönemde 90 hâlâ durmalı.
5. Robotik dersinin ilk dönem notunu yeniden **85,5** olarak gir. Sayfayı yenileyip her iki dönemin notlarını kontrol et.
6. **Excel indir** düğmesine bas. Özel not uyarısını önce iptal et. Sonra onayla. İndirilen `.xlsx` dosyasını Excel veya Numbers ile aç.
7. Alt kısımdaki 10 sayfaya bak. **Yazılılar** içinde iki notu, **Haftalar** içinde 15/20 sonucunu, **Denemeler** içinde Ada’nın sınavlarını ve **Görüşmeler** içinde özel notu kontrol et.

- [ ] **Beklenen sonuç** — İki dönem bilgisi korunur. Dosya açılır ve Türkçe harfler doğru görünür. **Excel öğretmen kopyasıdır. Veliye gönderme.**

## 10. Aynı kayıt iki yerde açılırsa veya internet kesilirse

### İki sekme

1. Ada’nın öğrenci ekranında tarayıcı sekmesine sağ tıkla. **Çoğalt** seçeneğini kullan. İki sekmede de aynı öğrencinin açık olduğunu kontrol et.
2. İlk sekmede tamamlanmamış bir konuyu işaretle. Adını not et ve “Kaydedildi” yazısını bekle.
3. İkinci sekmeyi yenilemeden başka konuyu işaretle. Kayıt çakışması uyarısı çıkmalı.
4. **Kaydedilemedi · Güncel verileri yükle** düğmesine bas. İlk seçimin durduğunu gör. İkinci seçimi tekrar yap ve yenile.

- [ ] **Beklenen sonuç** — İkinci sekme, ilkinin kaydını sessizce silmez. Güncel sayfadan yaptığın son işlem kaydolur.

### Bağlantı kesintisi — isteğe bağlı ileri kontrol

1. Bora’da **Yeni Deneme Ekle** ekranını aç. “Bağlantı testi” yaz ve bir derse 5 doğru gir. Henüz kaydetme.
2. Chrome’da sağ üstte **⋮ → Diğer araçlar → Geliştirici araçları** yolunu aç. **Network / Ağ** sekmesinde **No throttling** listesinden **Offline** seç. Bu ayar o sekmenin internetsiz çalışmasını taklit eder.
3. **Kaydet** düğmesine bas. Hata uyarısı çıkmalı. Form açık kalmalı.
4. Hemen **No throttling** seçeneğine dön. Aynı formu tekrar kaydet. Sayfayı yenile. Bir adet “Bağlantı testi” olmalı.
5. İstersen ağ ayarını geçici olarak yavaş bağlantıya getir. Ada’da konu işaretledikten hemen sonra Bora’ya geç. Ada’nın işaretleri Bora’da görünmemeli. Sonunda tekrar **No throttling** seç.
6. Vercel Preview’da Bora’nın detay sayfasını aç. Kaydedilmemiş form kalmadığından emin ol. Adresi not et. **Offline** seçip sayfayı yenile. Çevrimdışı sayfası açılırsa **No throttling** seçip **Yeniden Dene** düğmesine bas. Aynı adreste Bora’nın detayını görmelisin.

- [ ] **Beklenen sonuç** — Başarısız işlem tamamlanmış gibi gösterilmez. Tekrar kaydettiğinde fazladan kayıt oluşmaz.

## 11. Yönetici, başka öğretmen ve küçük ekran

Bu adımlarda gerekli hesap yoksa ilgili kutunun yanına “denenmedi” yaz. Test için gerçek öğretmenlerin yetkilerini değiştirme.

1. Ada’nın öğretmen detay adresini kopyala. İkinci bir öğretmen hesabını ayrı bir tarayıcı profilinde aç. Adresi yapıştır. Ada’nın detaylarını görmemeli. Burada kullandığın adres öğretmen sayfası olmalı, veli bağlantısı değil.
2. Yönetici hesabında **Yönetici Paneli → Genel Durum** bölümüne gir. Öğretmen grubunu açıp kapat. Ada’nın haftalık hedefini, çözülen sayısını ve ilerleme yüzdesini öğretmen ekranıyla karşılaştır. Görüşme notlarını görmemelisin.
3. **Deneme** bölümünde dünkü TYT sonuçlarını aç. “Ada TYT 2” ve Deniz’in “Örnek TYT” sınavları aynı gün ve türde olsa da ayrı listelenmeli.
4. Eşit sıralamayı denemek için Deniz’e **Ada TYT 1** ile aynı ad, tarih ve türde 24 netlik bir sonuç ekle. İki öğrencinin de aynı sırayı aldığını doğrula. Bu testi diğer deneme kontrolleri bittikten sonra yap.
5. Chrome geliştirici araçlarında telefon simgesini aç. Genişliği önce **375**, sonra **768** yap. Öğrenci kartı, görüşme formu, karne kontrolü, rapor ve yazılılar arasında dolaş. Kaydet ve kapat düğmelerine ulaşabilmelisin.
6. Çıkış yap. Önceden kopyaladığın öğretmen adresini yenile. Giriş yapmadan öğrenci ayrıntılarına erişememelisin.

- [ ] Öğretmen erişimi doğru.
- [ ] Yönetici özeti ve sıralamalar doğru.
- [ ] Küçük ekranda temel işlemler kullanılabiliyor.

## 12. Sınıf değişikliği ve arşivleme

### Sınıf değişikliği

1. Ada’nın açık planını, Excel’deki geçmiş haftasını, yazılılarını, denemelerini ve görüşmelerini not et.
2. Öğrenci bilgilerini düzenle. Sınıfı **Mezun** yapıp güncellemeyi önce iptal et. Sınıf 12 olarak kalmalı.
3. Aynı işlemi onayla. Sayfayı yenile. Sınıf **Mezun** olmalı. Ders seçimi varsayılana döner. Mezun öğrenciler için okul notları gizlenir.
4. Sınıfı yeniden **12**, alanı **Sayısal** yap. Önceden not aldığın kayıtları karşılaştır. Excel dosyasında **Özet** sayfasını kontrol et.

### Arşivleme

1. Ada için tekrar yeni bir veli bağlantısı oluştur. Öğrenci detay adresini de ayrı bir sekmede açık bırak.
2. **Arşivle** düğmesine bas. Önce iptal et, sonra onayla. Ada aktif öğrencilerden çıkmalı. Yönetici listesini ve açık adresleri yenile. Eski öğretmen detay sayfası ve veli bağlantısı öğrenci bilgilerini göstermemeli.
3. **Öğretmen Paneli → Arşiv → Ada → Arşivden çıkar → Geri getir** yolunu izle. **Aktif öğrenci** kartına dön.
4. Ada’nın görüşmelerini ve notlarını, denemelerini ve haftalarını arşiv öncesiyle karşılaştır. Eski veli bağlantısını tekrar açmayı dene.

- [ ] Ada listeye döndü. Kayıtları duruyor. Eski veli bağlantısı hâlâ kapalı.

### Öğrenci detayından doğrudan silme

**Kalıcı silme geri alınamaz.** Bu denemeyi yalnızca geliştirme ortamında, yeni oluşturacağın boş bir örnek kayıtla yap. Kayıtları korumak istiyorsan **Arşivle** seçeneğini kullan.

1. `TEST SİLME 02` adlı boş bir öğrenci oluştur ve detayını aç. **Arşivle** ve **Kalıcı sil** seçenekleri yan yana görünmeli.
2. **Kalıcı sil** düğmesine bas. Adı boş bırak, sonra yalnızca `TEST` yaz. Her iki durumda da kırmızı onay düğmesi pasif olmalı.
3. `TEST SİLME 02` yaz. Düğme etkinleşmeli. **İptal** seç. Kayıt hâlâ açık olmalı.
4. Pencereyi yeniden aç. Kutu boş olmalı. Yalnızca bu test öğrencisinin tam adını yazıp **Kalıcı sil** ile onayla. Öğretmen paneline dönmelisin.
5. Listeyi yenile. Örnek öğrenci aktif listede veya arşivde görünmemeli. Diğer öğrenciler korunmalı.

### Arşivden kalıcı silme

**Bu işlem uygulamadan geri alınamaz.** Yalnızca geliştirme ortamında, bu adım için oluşturacağın boş bir kayıtla dene. Ada, Bora veya gerçek bir öğrenci üzerinde deneme.

1. **Yeni Öğrenci Ekle** ile `TEST SİLME 01` adında bir öğrenci oluştur. Aktif kartta yalnızca arşivleme seçeneği olmalı.
2. Bu öğrenciyi arşivle. **Öğretmen Paneli → Arşiv** bölümünde kartında **Arşivden çıkar** ve **Kalıcı sil** seçeneklerini görmelisin.
3. **Kalıcı sil** düğmesine bas. Açılan pencerede öğrenci adını kontrol et. **İptal** seç. Sayfayı yenileyip arşivi aç. Kayıt hâlâ görünmeli.
4. İki sekmede arşivi aç. İlkinde silme penceresini açık bırak. İkincisinde aynı test öğrencisini arşivden çıkar. İlk sekmedeki eski onayı kullanınca işlem reddedilmeli. Yenilediğinde öğrenci aktif listede olmalı.
5. Öğrenciyi tekrar arşivle. **Kalıcı sil** düğmesine bas. Adın `TEST SİLME 01` olduğunu doğrulayıp kırmızı **Kalıcı sil** düğmesiyle onayla. Yenilediğinde öğrenci ne aktif listede ne de arşivde görünmeli.

- [ ] Diğer öğrencilerin kayıtları korundu. Kalıcı silme yalnızca seçtiğim test öğrencisini etkiledi.

## 13. Excel ve veritabanı yedeği

**Excel indir** öğretmenin okuyacağı bir dosya üretir. **Veritabanı yedeği** öğrenci ve personel kayıtlarının geri yükleme için saklanan şifreli kopyasıdır.

Yedekleme aracı hazırdır. Otomatik çalışma ayrıca kurulmalıdır. Uygulamayı açmak tek başına yedek oluşturmaz.

1. Bu denemeyi uygulamayı kuran kişiyle yap. [Yedekleme rehberini aç](../scripts/yedekleme.md). Örnek bağlantıdaki veritabanının `yks-development` olduğunu teyit et.
2. Rehberdeki hazırlığı tamamlayıp yedek oluştur. “Doğrulandı” mesajında görünen öğrenci ve personel sayılarını Compass ile karşılaştır.
3. Rehberdeki dosya doğrulamasını yap. Ayrı bir yerel MongoDB sunucusu varsa geri yükleme provasını da çalıştır. Prova yeni bir veritabanı oluşturur. Canlı veritabanı seçme.

- [ ] Şifreli dosya oluşturuldu ve doğrulandı.
- [ ] Ayrı bir yerel veritabanına geri yükleme provası tamamlandı.

## 14. Gerçek PDF veya fotoğrafla tekli tarama — isteğe bağlı

> **Bu bölüm Gemini kotası kullanır.** Anahtar, uygulamanın Google’a tarama isteği göndermesini sağlayan gizli bilgidir. Ücretsiz kullanım için anahtarın bağlı olduğu projeyi [Google AI Studio](https://aistudio.google.com/) üzerinden kontrol et. **Free Tier** yazdığından emin değilsen taramayı başlatma. Uygulama hesabının ücret durumunu kendiliğinden doğrulayamaz.

1. Hayalî bir öğrenci için tek sınav içeren, en fazla 4 MB boyutunda bir PDF, JPG veya PNG hazırla. Gerçek ad, okul, öğrenci numarası veya fotoğraf kullanma.
2. Öğretmen panelinde toplu yükleme düğmesi olmamalı. Örnek öğrenciyi aç. **Deneme Analizi → Karneden Tara (AI)** düğmesine bas. Pencerenin başlığındaki adı kontrol et. Yalnızca tek dosya seçilebilmeli. Seçim tek başına tarama başlatmamalı.
3. Anahtarı yalnızca ilgili alana yaz. Ücretsiz projeyi ve belge paylaşımını kontrol ettiysen onay kutusunu işaretle. **Bu karneyi tara** düğmesine bir kez bas.
4. Masaüstünde soldaki orijinal belgeyi sağdaki sonuçlarla karşılaştır. Dar ekranda **Karne** ve **Sonuçlar** düğmeleriyle geçiş yap. Ad, tarih, tür, her dersin doğru/yanlış/boş değerleri ve konu satırlarını karşılaştır.
5. Aynı isimli öğrenci varsa kimliğin son karakterlerini kontrol et. Yanlış öğrencinin kaydını onaylama. Ders veya konu eksikse **+ Ders** ya da **+ Konu** ile tamamla. Fazla konu varsa **Satırı sil** seçeneğini kullan.
6. İsim belirsizse doğru öğrencide olduğunu kontrol et. Yanlış öğrencideysen kaydetmeden çık. Sonuçları belgeyle karşılaştır, istediğin ödevleri seç ve doğrulama kutusunu işaretle.
7. **Kaydet** düğmesine bas. Sayfayı yenile. Sınav yalnızca açtığın öğrenciye kaydedilmeli. Seçilen ödevler Haftalık Plan’da görünmeli.
8. Pencereyi kapatıp tekrar aç. Anahtar alanı boş olmalı. Kota hatasını denemek için art arda gerçek istek gönderme. Bir tarama bir istek kullanır. Gönderilen bir isteği iptal etmek kotayı geri getirmeyebilir.

- [ ] Orijinal belge ile kaydedilen ders ve konu sonuçları eşleşiyor.
- [ ] Onaylanmamış sonuç kaydedilmedi. Öğrencilerin karneleri karışmadı.

## Testi bitirirken

- [ ] Ağ ayarını normale döndürdüm. Bekleyen süre veya ertesi gün kontrolünü ayrıca not ettim.
- [ ] Örnek öğrencileri tekrar kullanmayacaksam arşivledim. Öğretmen Excel dosyasını ve bağlantıları paylaşmadım.
- [ ] Hata bulduğum ve deneyemediğim adımları ayrı ayrı yazdım.

**Şu durumlarda testi durdur ve canlıya geçme.** Gerçek öğrenci kayıtları beklenmedik şekilde görünüyorsa, veri kayboluyorsa, başka öğretmen öğrenciyi açabiliyorsa, özel not veliye görünüyorsa veya kapatılmış bir bağlantı yenilendiğinde hâlâ açılıyorsa.

### Hata bildirmek için kopyala

```text
Denediğim bölüm ve adım =
Örnek öğrenci =
Kullandığım cihaz ve tarayıcı =
Hangi düğmeye bastım =
Ne olmasını bekledim =
Ekranda ne oldu =
Yenileyince ne gördüm =
Tarih ve saat =
```

Örneğin “3. bölüm, 3. adım. TEST Ada’da ikinci konuyu kaldırdım. Hedefin 20 olmasını bekledim. Ekranda 50 kaldı. Sayfayı yenileyince 20 oldu.” Bu kadar bilgi sorunu tekrar denemek için iyi bir başlangıçtır. Görsel eklersen e-posta, öğrenci bilgileri, anahtarlar ve rapor adreslerini kapat.

## Faz 3 hesap ve kota kontrolü

- Mobilde **Profil** sekmesini, masaüstünde sağ üstteki öğretmen adını aç. Test öğretmenleri A ve B mevcut hesapları temsil eder ve Pro kullanır.
- Daha önce kayıtlı olmayan doğrulanmış bir Google hesabıyla giriş yaptığında ücretsiz planda 3 aktif öğrenci ve 30 günde 6 başarılı AI taraması hakkı görünür. Dördüncü öğrencide Pro uyarısını kontrol et. Birini arşivleyince yer açılır. Yerini doldurduğunda arşivden geri yükleme de sınıra takılır.
- Tarama hakları kayıt anından itibaren 30 günde bir yenilenir. Başarısız taramalar kotadan düşmez. Manuel deneme girişi tarama hakkı kullanmaz.
- Node 22.15+ ile `node --test tests/*.test.mjs` çevrimdışı testleri çalıştırır. `node tests/dev-commercial.mjs` yalnızca geliştirme veritabanında geçici hesaplar oluşturur, eşzamanlı istekleri ve sahipliği sınar, sonra bu kayıtları temizler. Google profilini ve Gemini yanıtını taklit eder. Veritabanı eşzamanlı öğrenci ekleme için MongoDB transaction desteğine sahip olmalıdır.
- Yerel sunucu çalışırken `node tests/dev-teachers.mjs` gerçek geliştirme oturumlarıyla profil ve karşılıklı erişim kontrollerini yapar.
