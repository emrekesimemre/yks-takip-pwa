# MentorApp Dev

Bu Capacitor projesi yalnızca yerel geliştirme içindir. com.mentorapp.dev kimliğiyle çalışır. Next.js ve MongoDB bilgisayarda çalışan sunucu üzerinden kullanılır. Uygulama sunucu olmadan çalışmaz. Bu ayarlarla mağazaya göndermeyin.

## İlk kurulum

Proje kökünde Node 22 ile çalıştırın. Mevcut web bağımlılıkları ve geliştirme için ayarlanmış .env.local gereklidir.

```sh
npm --prefix mobile ci
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Mobil denemede Next.js geliştirme rozeti alt menüyü kapatıyorsa `.env.local` içine `MOBILE_DEV=true` ekleyip sunucuyu yeniden başlatın. Bu ayar aynı sunucuya bağlanan masaüstü tarayıcılarında da geliştirme rozetini kapatır.

## Android

Android Studio'dan tek bir emülatör başlatın. İkinci terminalde proje kökünden çalıştırın.

```sh
npm --prefix mobile run android:dev
```

Komut debug APK oluşturur, emülatörün 3000 portunu bilgisayara yönlendirir ve uygulamayı açar. Emülatör yeniden başlarsa komutu tekrarlayın. macOS dışındaki sistemlerde JAVA_HOME ve ANDROID_HOME tanımlayın.

## iOS

Xcode kurulu Mac üzerinde aşağıdaki komutlardan sonra Xcode içinde iPhone simülatörü seçip Run düğmesine basın.

```sh
npm --prefix mobile run sync
npm --prefix mobile run ios
```

## İlk kontrol

Giriş sayfasında Google ile giriş düğmesini kontrol edin. Bu sürümde mobil oturum aktarımı henüz yoktur. Google girişini, özel öğrenci verilerini ve rapor indirmelerini ayrı test edin. Fiziksel iPhone için localhost bilgisayara yönlenmez.

## Pixel 7 ile mobil kontroller

- Test öğretmeniyle giriş yaptıktan sonra Öğrenciler sekmesinde arama yapın. Geri tuşu önce açık klavyeyi kapatır. Tekrar basıldığında özet açılır.
- Hızlı İşlem üzerinden Yeni öğrenci ekle formunu açın. Notlar alanına dokunun. Form kaydırılabilmeli ve Kaydet düğmesi erişilebilir kalmalı. Veri kaydetmeden geri dönün.
- Öğrenciler sekmesinden bir öğrenci seçin. Yatay sekme çubuğunda beş bölümü kontrol edin. Haftalık Program ve Konu İlerlemesi içinde ders başlıklarına dokunarak konu kartlarını açın. Geri tuşu öğrenci listesine dönmeli.
- Hızlı İşlem üzerinden bir öğrenci seçin. Kamerayla çek düğmesi sistem kamerasını açar. Fotoğraf veya PDF seç düğmesi yalnızca seçilen belgeye erişir. Android sistem uygulamalarını kullandığımız için geniş galeri ve doğrudan kamera izinleri istenmez.
- Kişisel bilgi içermeyen büyük bir JPG ile önizlemedeki dosya boyutunu kontrol edin. Fotoğraflar en fazla 1600 piksel genişliğe ve 3200 piksel yüksekliğe ölçeklenip JPEG olarak hazırlanır. PDF değişmeden kalır. Sunucuya gidecek dosya en fazla 4 MB olmalıdır. Bu kontroller için Gemini anahtarı veya gerçek tarama gerekmez.
