"use client";

import { useAndroidBack } from "@/components/ui/useAndroidBack";
import { useRef, useState } from "react";
import { supportEmail } from "@/lib/contact";

export default function PrivacyNotice() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useAndroidBack(open, () => dialog.current?.close(), 50);
  return (
    <div className="text-center">
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
        className="min-h-11 rounded-lg px-2 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500"
      >
        Gizlilik ve KVKK Aydınlatma Notu
        <span className="block text-xs text-slate-600">Veri silme ve dışa aktarma</span>
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        aria-labelledby="privacy-title"
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white text-left text-slate-700 shadow-xl backdrop:bg-slate-950/60"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-slate-200 bg-white p-4">
          <h2 id="privacy-title" className="font-bold text-slate-900">
            Gizlilik ve KVKK Aydınlatma Notu
          </h2>
          <form method="dialog">
            <button className="btn-secondary">Kapat</button>
          </form>
        </div>
        <div className="space-y-4 p-5 text-sm leading-6">
          <p>
            <strong>Veri sorumlusu</strong> Emre Kesim (MentorApp Geliştiricisi), Google üzerinden
            elektronik olarak alınan ad, e-posta ve giriş bilgilerinizi yalnızca hesabınızı oluşturmak,
            girişinizi doğrulamak ve hizmeti sunmak için işler. Bu işlemler hizmet sözleşmesinin
            kurulması ve yerine getirilmesi için gerekli bilgilere dayanır.
          </p>
          <p>
            Hesap ve giriş bilgileriniz hizmet sunumu dışında üçüncü taraflarla paylaşılmaz. Giriş,
            barındırma ve e-posta hizmetlerinde teknik sağlayıcılar kullanılır. Veliye rapor
            gönderirseniz e-posta adresiniz alıcıya görünür.
          </p>
          <p>
            <strong>Öğrenci verileri.</strong> Sisteme öğrenci verisi giren öğretmenler, ilgili öğrenci
            ve velilere gerekli bilgilendirmeyi yaptıklarını ve gereken onayları aldıklarını beyan eder.
            AI taramasını seçtiğinizde karne dosyası okunmak üzere Google Gemini’ye gönderilir.
            Yüklemeden önce gereksiz kişisel bilgileri kapatın.
          </p>
          <p>
            <strong>Veri dışa aktarma ve silme</strong><br />
            Öğrenci sayfasında “Excel indir” ile öğretmen kopyasını alabilirsiniz. Dosya özel
            görüşme notlarını da içerir. Öğrenciyi silmek için önce “Arşivle”, ardından
            öğrenci listesindeki Arşiv bölümünde “Kalıcı sil” seçeneğini kullanın.
            Arşivleme kayıtları saklar. Hesap verilerinizle ilgili talepler için aşağıdaki
            adrese yazabilirsiniz.
          </p>
          <p>
            KVKK’nın 11. maddesi kapsamında verilerinizin nasıl işlendiğini ve kimlere aktarıldığını
            öğrenmek, düzeltme veya şartları oluştuğunda silme istemek ve diğer haklarınızı kullanmak
            için bize ulaşabilirsiniz.
          </p>
          <a href={`mailto:${supportEmail}`} className="break-all font-semibold text-blue-700 underline">
            {supportEmail}
          </a>
        </div>
      </dialog>
    </div>
  );
}
