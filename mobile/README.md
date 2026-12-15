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
