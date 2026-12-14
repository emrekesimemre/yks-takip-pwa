# MentorApp yönetici paneli kontrolü

**Yalnızca geliştirme ortamında ve uydurma öğrencilerle çalış.** Adres çubuğunda development önizlemesini veya yerel uygulamayı görmelisin. Önceden oluşturduğun örnek kaydı MongoDB Compass'ta `yks-development` altında doğrula. Bağlantıdan emin değilsen kayıt değiştirme. `test` isimli veritabanı canlı kullanımda olabilir.

Bu listeyi sırayla uygula. Beklediğin sonucu görürsen kutuyu işaretle. İkinci öğretmen hesabı yoksa o kontrolleri “denenmedi” olarak bırak. Yeni personel ekleme kapalı.

## 1. Giriş ve yetkiler

- [ ] Gizli pencerede giriş yapmadan test sitesinin adresinin sonuna `/admin` yaz. Giriş ekranına dönmelisin.
- [ ] Yalnız öğretmen yetkili bir hesapla aynı adresi aç. Öğretmen paneline dönmeli, yönetici verilerini görmemelisin.
- [ ] Yönetici hesabıyla gir ve **Yönetici Paneli** düğmesine bas. **Genel Durum** ve **Deneme** sekmeleri görünmeli. **Personel** sekmesini yalnızca uygulama ayarlarında ana yönetici olarak tanımlanan hesaplar görür.

## 2. Öğrenci listesi ve Excel'de açılan CSV dosyası

- [ ] Öğretmen panelinde örnek öğrencinin adını **İpek Test** yap. Haftalık hedefini ve çözdüğü soru sayısını not et. Yönetici panelini yenile ve aynı öğrenci için iki sayıyı ayrı ayrı karşılaştır.
- [ ] **Genel Durum** aramasına `ipek` yaz. İpek Test görünmeli. Öğretmen başlığına tıklayınca liste kapanmalı, yeniden tıklayınca açılmalı.
- [ ] **Arama Sonuçlarını İndir** düğmesine bas. İnen dosyayı aç. Yalnızca eşleşen satırlar gelmeli. Excel tek sütun gösterirse içe aktarırken ayırıcı olarak virgül seç.
- [ ] Aramayı temizle ve tek öğretmen seç. Öğrenci listesi ve indirilen satırlar öğretmene göre değişmeli. Üstteki sayılar kurum genelini göstermeye devam etmeli.
- [ ] Aramaya eşleşmeyen bir ad yaz. İndirme düğmesi pasif olmalı. Aramayı temizle.

## 3. Deneme sıralaması ve PDF

Öğretmen panelinde üç örnek öğrenciye aynı gün, aynı türde ve **Bahar 1** adıyla deneme gir. TYT Türkçe için sırasıyla 20, 20 ve 10 doğru gir. Yanlışları sıfır bırak. Diğer derslerde net olmasın.

- [ ] Yönetici panelini yenile. **Deneme** sekmesinde Bahar 1'i seç. Katılım 3, sıralar **1, 1, 3**, ortalama yaklaşık **16,67** olmalı.
- [ ] Aynı gün bir öğrenciye **Bahar 2** ekle ve sayfayı yenile. İki sınav ayrı seçilebilmeli. Bahar 2'de yalnızca bir öğrenci görünmeli.
- [ ] İkinci öğretmenin farklı bir günde kendi denemesi varsa o öğretmeni seç. Tarihler, sınavlar, katılım ve ortalama yalnızca o gruba ait olmalı. Denemesi olmayan öğretmen seçildiğinde önceki liste kaybolmalı.
- [ ] Telefonda **Sıralama Listesini İndir (PDF)** düğmesine bas. Dosyayı aç. Adı, tarihi, öğretmeni, sağdaki net sütununu ve son satırı kontrol et. **Yazdır** önizlemesinde filtreler görünmemeli. Yazdırmadan kapat.
- [ ] Örnek bir öğrenciyi öğretmen panelinden arşivlersen yönetici ekranını yenile. Öğrenci hem genel listeden hem deneme sonuçlarından çıkmalı.

## 4. Personel

- [ ] Ana yöneticiyle **Personel** sekmesini aç. Yeni personel eklemenin kapalı olduğunu belirten açıklama görünmeli. Yeni kayıt formu bulunmamalı.
- [ ] Kendi hesabında **Yönetici** kutusu ve **Sil** düğmesi pasif olmalı.
- [ ] Yalnızca örnek bir hesapta kalem simgesine bas. Adı boşaltınca **Kaydet** pasif olmalı. **Vazgeç** değişiklik yapmadan kapatmalı. Geçici bir ad kaydet, yenile ve ardından önceki adı geri yaz.
- [ ] Örnek personelde **Sil** düğmesine basıp uyarıyı oku ve **iptal et**. Kayıt yerinde kalmalı. **Kaldır** işlemini onaylama. Panelden yeniden hesap ekleyemezsin.

Rol değişikliği erişimi değiştirir ve e-posta gönderebilir. Gerçek hesaplarda deneme. Silme ve rol değiştirme senaryoları örnek verilerle tarayıcıda kontrol edildi.

## Hata görürsen

Sekmenin adını, kullandığın test rolünü, son tıkladığın düğmeyi, beklediğin ve gördüğün sonucu yaz. Ekran görüntüsünden öğrenci bilgilerini ve e-posta adreslerini gizle.
