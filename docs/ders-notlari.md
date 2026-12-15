> Dersteki özgün geliştirme notlarıdır. Güncel yerel kurulum için [README](../README.md) dosyasını izleyin.

# AkademiLMS — BTÖ-303 Ara Uygulama 5 (E-Öğrenme Ortamı)

Moodle'dan esinlenen, **Yazılım ve Yapay Zekâ Akademisi** temalı beş modüllü e-öğrenme ortamı. Next.js (App Router), TipTap biçimli metin editörü, `sanitize-html` XSS koruma katmanı ve bulut PostgreSQL (Neon / Supabase) + yerel otomatik yedek veri tabanı mimarisiyle geliştirilmiştir.

## Demo Hesaplar

Giriş sayfasında (`/giris`) giriş yapmadan görülebilir ve tek tıkla test edilebilir:

| Rol | E-posta | Şifre |
| --- | --- | --- |
| **Öğretmen** | `ogretmen@demo.com` | `Demo1234` |
| **Öğrenci** | `ogrenci@demo.com` | `Demo1234` |

## Mimari ve Ortak Kurallar

1. **Biçimli Metin Editörü (TipTap):** Uzun metin girilen **6 alanın tamamında** (ders içeriği, ödev açıklaması, ödev teslim yanıtı, öğretmen geri bildirimi, duyuru içeriği ve profildeki "hakkında" alanı) Kalın, İtalik, Altı Çizili, Başlık (H2/H3), Madde İşaretli/Numaralı Liste, Bağlantı, Alıntı ve Kod Bloğu araç çubuğuna sahip editör kullanılmıştır.
2. **Güvenli Gösterim (XSS Koruması):** Girilen HTML içerikler hem sunucuya kaydedilirken hem de `<SafeHtml />` bileşeniyle gösterilirken `sanitize-html` ile temizlenir; `<script>`, `onerror` ve `javascript:` bağlantıları çalıştırılmaz.
3. **Sunucu Taraflı Yetkilendirme:** Tüm sayfa ve API uç noktalarında (`401` / `403`) rol ve sahiplik denetimi sunucuda uygulanır. Öğrenci hesabıyla `/uyeler`, `/dersler/yeni` veya kayıtlı olunmayan bir dersin ödev sayfası doğrudan açıldığında `403 Yetkisiz Erişim` ekranı döner.
4. **İlişkisel Kayıt Bütünlüğü (Cascade):** Bir üye, ders veya ödev silindiğinde bağlı kayıtlar (katılımlar, ödevler, teslimler, duyurular) kademeli olarak hatasız temizlenir.
5. **Farklılaştırıcı Özellikler:**
   - **İnteraktif Ödev Takvimi (`/takvim`):** Aylık takvim ızgarası ve durum filtreli (Açık, Teslim Edilen, Süresi Geçen) ödev zaman çizelgesi.
   - **Ders ve Genel İlerleme Göstergesi:** Öğrencinin tamamladığı ödev yüzdesini (`%`) gösteren dinamik ilerleme çubukları.

## Yerel Kurulum ve Çalıştırma

```bash
npm install
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır. `DATABASE_URL` tanımlanmamışsa yerel ortamda otomatik olarak `data/db.json` üzerinden demo verilerle çalışır.

## Vercel ve Bulut Veri Tabanı (Neon / Supabase) Yayını

1. **Neon** veya **Supabase** üzerinde ücretsiz bir PostgreSQL veri tabanı oluşturun ve bağlantı dizgesini (`postgresql://...`) kopyalayın.
2. Projeyi Vercel'e aktarın ve **Environment Variables** bölümüne şu değişkenleri ekleyin:
   - `DATABASE_URL`: PostgreSQL bağlantı adresiniz
   - `JWT_SECRET`: Rastgele güvenli bir gizli anahtar dizgesi
3. Uygulama ilk çalışmada PostgreSQL tablolarını (`bto303_users`, `bto303_courses`, `bto303_enrollments`, `bto303_assignments`, `bto303_submissions`, `bto303_announcements`) ve demo hesapları/verileri otomatik olarak oluşturur.
