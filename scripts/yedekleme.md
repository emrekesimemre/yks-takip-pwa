# MentorApp yedekleme ve geri yükleme provası

Bu araç elle çalıştırılana veya zamanlanana kadar hiçbir işlem yapmaz. Uygulamanın `.env` ve `.env.local` dosyalarını kendisi okumaz. Aşağıdaki örnek geliştirme veritabanı içindir.

## 1. Hazırlık

Node 22.22 ve proje bağımlılıkları kurulu olmalı. Proje dışında, yalnızca kendi hesabının okuyabildiği bir dosya oluştur. Terminalde proje klasöründeyken çalıştır.

```sh
mkdir -p -m 700 "$HOME/.mentorapp"
touch "$HOME/.mentorapp/backup.env"
chmod 600 "$HOME/.mentorapp/backup.env"
```

Dosyayı editörde aç. Atlas'ta yalnızca `yks-development` üzerinde `read` yetkisi olan ayrı bir kullanıcı tercih et. Atlas bağlantısında veritabanı adını açıkça yaz. Örnek alanları değiştir. Klasör için tam yol kullan.

```dotenv
BACKUP_URI="mongodb+srv://KULLANICI:PAROLA@SUNUCU/yks-development"
BACKUP_DB=yks-development
BACKUP_DIR="/Users/KULLANICI/.mentorapp/yedekler"
BACKUP_PASSWORD="BURAYA_BENZERSIZ_RASTGELE_UZUN_PAROLA"
```

Parola yöneticisiyle en az 32 karakterlik rastgele, ayrı bir yedek parolası üret. Güvenli bir kopyasını farklı bir yerde tut. Parolayı kaybedersen yedeği açamazsın. URI içindeki özel karakterleri URL biçiminde kodla. Gizli bilgileri Git'e veya ekran görüntüsüne ekleme.

## 2. Yedek al ve dosyayı doğrula

```sh
node --env-file="$HOME/.mentorapp/backup.env" scripts/backup.mjs create
```

Araç aynı MongoDB anlık görüntüsünden `students` ve `staffs` belgelerini okur. Bunlara arşivler, özel notlar ve paylaşım anahtarları dahildir. İndeks tanımlarını da alır. Bu iki koleksiyonun mevcut olması ve sunucunun anlık görüntü okumayı desteklemesi gerekir. Araç küçük veritabanları için tüm yedeği bellekte işler.

BSON belgelerini sıkıştırır, AES-256-GCM ile şifreler, yeni bir `.yks` dosyasına yazar ve tekrar açar. “Doğrulandı” çıktısındaki isim ve sayıları Compass ile karşılaştır. Eski yedekler otomatik silinmez. Şifreli dosyanın ayrıca başka bir diskte kopyasını sakla.

Aşağıdaki komutlarda yolu ilk komutun yazdığı dosya yolu ile değiştir. Doğrulama için yalnızca parola gerekir. Bu adım ağ bağlantısı olmadan da çalışır.

```sh
node --env-file="$HOME/.mentorapp/backup.env" scripts/backup.mjs verify "/tam/yol/dosya.yks"
```

## 3. Geri yüklemeyi dene

Yalnızca test verileriyle, kendi bilgisayarında çalışan ayrı bir MongoDB sunucusunda dene. `127.0.0.1:27017` adresinde başka bir sunucuya tünel veya port yönlendirmesi olmamalı. Compass tek başına MongoDB sunucusu başlatmaz.

```sh
node --env-file="$HOME/.mentorapp/backup.env" scripts/backup.mjs restore-check "/tam/yol/dosya.yks"
```

Araç yalnızca bu yerel adreste `yks-restore-check-<rastgele kimlik>` adlı yeni bir veritabanı açar. İndeksleri oluşturur, belgeleri yazar ve her belgeyi yedekle karşılaştırır. “Yerel geri yükleme doğrulandı” çıktısını ve Compass'ta örnek öğrencinin deneme, hafta ve notlarını kontrol et. Başarısız denemelerde kısmi kopya kalabilir. Araç hiçbir veritabanını silmez. Prova sonrasında yerel kopyanın şifresiz veri içerdiğini unutma.

Bu araç tüm Atlas projesini, Atlas yetkilerini, Google veya Vercel ayarlarını yedeklemez. Önceden Compass ile aldığın JSON veya CSV dosyaları bu biçimden farklıdır.

## 4. İsteğe bağlı günlük zamanlama

Önce elle yedeklemeyi doğrula. Mac'te terminalde `command -v node` ve proje klasöründe `pwd` ile tam yolları bul. `crontab -e` ile mevcut satırları koruyarak örnek satırı kendi yollarına göre ekleyebilirsin.

```cron
0 20 * * * "/TAM/YOL/node" --env-file="$HOME/.mentorapp/backup.env" "/PROJE/YOLU/scripts/backup.mjs" create >> "$HOME/.mentorapp/backup.log" 2>&1
```

Her gün 20.00'de bilgisayarın açık, uyanık ve ağa bağlı olması gerekir. macOS masaüstü erişim kısıtları zamanlanmış işi engelleyebilir. İlk çalışmadan sonra günlüğü ve yeni dosyanın tarihini kontrol et. Kapatmak için sadece eklediğin satırı çıkar. Aylık geri yükleme provası yap ve disk alanını kontrol et. Geliştirmeye ait zamanlama canlı verileri yedeklemez.
