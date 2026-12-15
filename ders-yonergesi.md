# BTÖ-303 · Ara Uygulama 5 — E-Öğrenme Ortamı

Bu uygulamada Moodle'dan esinlenen, beş modüllü bir e-öğrenme ortamı geliştirecek ve Vercel'e yayınlayacaksınız.

## Genel bilgi

| Başlık | Açıklama |
| --- | --- |
| Süre | 4 saat (sınıf içi) |
| Çalışma biçimi | Bireysel |
| Yapay zekâ | Yapay zekâ ajanlarını kullanabilirsiniz |
| Teknoloji | Vercel'de çalışan bir yapı (ör. Next.js) ve bulut veri tabanı (ör. Supabase, Neon). Laravel Vercel'de doğrudan çalışmadığı için bu uygulamada kullanılmaz |
| Teslim | Vercel adresi (vercel.app), ödev olarak iletilir. Ayrı bir kanaldan paylaşım gerekmez |
| GitHub | Zorunlu değil |

## Senaryo ve roller

Bir üniversite için, öğretmenin ders ve ödev yönettiği, öğrencinin derse katılıp ödev teslim ettiği bir ortam kuruyorsunuz. Eğitim alanını siz seçersiniz (ör. kodlama kursu, dil kursu, öğrenci kulüpleri); örnek içerikleriniz bu alandan olsun.

| Rol | Yapabilecekleri |
| --- | --- |
| Öğretmen | Ders ve ödev oluşturur, katılma isteklerini yönetir, öğrenci ekler, teslimleri notlar, duyuru yapar, üyeleri yönetir |
| Öğrenci | Derse katılma isteği gönderir, derslerini ve ödevlerini görür, ödev teslim eder, notlarını ve duyuruları görür |

Yeni kayıt olan her üye öğrenci olur. Öğretmen rolünü yalnızca mevcut bir öğretmen verebilir.

### Demo hesaplar

Giriş sayfasında, giriş yapmadan görülebilecek şekilde iki demo hesap yazılı olmalı ve her zaman çalışmalıdır. Değerlendirme bu hesaplarla yapılacaktır.

| Rol | E-posta | Şifre |
| --- | --- | --- |
| Öğretmen | ogretmen@demo.com | Demo1234 |
| Öğrenci | ogrenci@demo.com | Demo1234 |

Hesapların yanında en az bir örnek ders, bir ödev ve bir duyuru hazır bulunması önerilir.

## Ortak kurallar

Aşağıdaki yedi kural tüm modüller için geçerlidir.

1. **Biçimli metin editörü.** Uzun metin girilen her alanda düz metin kutusu yerine Word benzeri bir rich text editörü kullanın: ders içeriği, ödev açıklaması, ödev teslim yanıtı, öğretmen geri bildirimi, duyuru içeriği ve profildeki "hakkında" alanı. Başlık, ad, tarih gibi kısa alanlar normal giriş alanı olarak kalır. Editör kütüphanesini (TipTap, Quill, Lexical ya da başka biri) siz seçersiniz. Araç çubuğunda en az kalın, italik, başlık, liste ve bağlantı bulunmalıdır.
2. **Güvenli gösterim.** Editörle girilen içerik başka bir kullanıcıya gösterilirken içindeki zararlı kod çalışmamalıdır.
3. **Yetki sunucuda denetlenir.** Bir sayfanın menüde görünmemesi yetki sağlamaz. Öğrenci hesabıyla öğretmene ait bir sayfanın ya da API adresinin doğrudan açılması da reddedilmelidir.
4. **Giriş zorunlu.** Giriş ve kayıt sayfaları dışındaki tüm sayfalar giriş gerektirir. Menü role göre değişir.
5. **Girdi doğrulama.** Boş zorunlu alanlar ve geçersiz tarihler sunucuda reddedilir; kullanıcıya anlaşılır bir mesaj gösterilir.
6. **İlişkili kayıtlar.** Bir üye, ders ya da ödev silindiğinde ona bağlı kayıtlara (katılım, ödev, teslim, duyuru) ne olacağına siz karar verirsiniz; uygulama hata vermemelidir.
7. **Gizli anahtarlar.** Veritabanı bağlantısı gibi gizli bilgiler kodun içine yazılmaz, ortam değişkenlerinde tutulur.

## Modüller

Her modül kendi içinde bir CRUD (oluşturma, listeleme, güncelleme, silme) yapısı içerir ve ayrı puanlanır. Modüller birbirine bağlıdır (ödev dersin, teslim ödevin içindedir); bu yüzden sırayla ilerlemeniz önerilir.

### Modül 1 — Üyelik ve roller

| İşlev | Beklenen davranış |
| --- | --- |
| Kayıt ve giriş | Ad soyad, e-posta ve şifreyle kayıt (yeni üye öğrenci olur); giriş ve çıkış. Aynı e-postayla ikinci kayıt engellenir, şifre düz metin saklanmaz |
| Profil ve üye listesi | Üye kendi profilini görür; öğretmen tüm üyeleri listeler |
| Düzenleme ve rol | Üye adını ve "hakkında" alanını düzenler; öğretmen bir üyenin rolünü değiştirir |
| Hesap silme | Üye kendi hesabını siler; öğretmen başka bir üyeyi siler |

Yetki: Üye başkasının profilini düzenleyemez. Üye listesi ve rol değişikliği yalnızca öğretmene açıktır.

### Modül 2 — Ders ve derse kayıt

| İşlev | Beklenen davranış |
| --- | --- |
| Ders oluşturma | Öğretmen başlık, kısa açıklama ve editörle yazılmış ders içeriğiyle ders açar |
| Listeleme ve detay | Herkes ders listesini (başlık, kısa açıklama, kendi katılım durumu) görür. Ders içeriği yalnızca dersin öğretmenine ve derse kayıtlı öğrencilere açılır |
| Düzenleme ve silme | Dersin öğretmeni dersi düzenler ve siler |
| Derse kayıt | Öğrenci "katılma isteği" gönderir ve bekleyen isteğini geri çekebilir. Öğretmen isteği onaylar ya da reddeder, ayrıca bir öğrenciyi doğrudan derse ekleyebilir veya çıkarabilir. Öğrenci kayıtlı olduğu dersten ayrılabilir |

Yetki: Dersi yalnızca sahibi olan öğretmen düzenler. Öğrenci yalnızca kendi adına istek gönderebilir; aynı derse ikinci istek engellenir.

### Modül 3 — Ödev

| İşlev | Beklenen davranış |
| --- | --- |
| Ödev oluşturma | Dersin öğretmeni derse bağlı ödev ekler: başlık, editörle açıklama, son teslim tarihi, maksimum puan |
| Listeleme ve detay | Ders içinde ödevler son teslim tarihine göre sıralı görünür; her ödevin durumu (açık, süresi geçti) belli olur |
| Düzenleme | Öğretmen ödevin tüm alanlarını günceller |
| Silme | Öğretmen ödevi siler |

Yetki: Ödevi yalnızca dersin öğretmeni ekler, düzenler ve siler. Ödevi yalnızca derse kayıtlı öğrenciler görür.

### Modül 4 — Teslim ve not

| İşlev | Beklenen davranış |
| --- | --- |
| Teslim | Öğrenci ödeve editörle yanıt yazarak teslim eder; ödev başına tek teslim yapılır |
| Teslimleri görme | Öğrenci kendi teslimini ve notunu görür. Öğretmen ödevin tüm teslimlerini ve kimlerin teslim etmediğini görür |
| Düzenleme ve geri çekme | Öğrenci, son teslim tarihine kadar ve not verilmeden önce teslimini düzenler ya da geri çeker |
| Notlandırma | Öğretmen puan (maksimum puanı geçemez) ve editörle geri bildirim yazar; öğrenci bunları "Notlarım" ekranında görür |

Yetki: Son tarih geçince teslim ve düzenleme sunucuda reddedilir. Öğrenci başkasının teslimini göremez. Puan yalnızca öğretmen tarafından verilir.

### Modül 5 — Duyuru

| İşlev | Beklenen davranış |
| --- | --- |
| Ekleme | Öğretmen kendi dersine başlık ve editörle yazılmış içerikli duyuru ekler |
| Listeleme | Öğrenci kayıtlı olduğu derslerin duyurularını ders sayfasında ve ana sayfada (son 5 duyuru, yeniden eskiye) görür |
| Düzenleme | Duyuruyu yazan öğretmen içeriğini günceller |
| Silme | Duyuruyu yazan öğretmen siler |

Yetki: Duyuruyu yalnızca yazan öğretmen düzenler ve siler. Öğrenci yalnızca kayıtlı olduğu derslerin duyurularını görür.

## Değerlendirme

Toplam 100 puan: beş modülün her biri 14 puan, üç çapraz kriter toplam 30 puandır. Her modül kendi içinde puanlanır.

| Bölüm | Puan |
| --- | --- |
| Modül 1 — Üyelik ve roller | 14 |
| Modül 2 — Ders ve derse kayıt | 14 |
| Modül 3 — Ödev | 14 |
| Modül 4 — Teslim ve not | 14 |
| Modül 5 — Duyuru | 14 |
| Biçimli içeriğin güvenli gösterilmesi | 10 |
| Yayın ve demo hesaplar | 10 |
| Farklılaştırıcı özellik ve tasarım kararları | 10 |
| **Toplam** | **100** |

### Modül başına 14 puan

- **İşlevler (8 puan):** Modül tablosundaki dört işlevin her biri 2 puandır; işlev eksiksiz çalışıyorsa tam puan alır.
- **Yetki (3 puan):** Modülün yetki kuralları sunucu tarafında uygulanıyor.
- **Doğrulama ve ilgili kayıtlar (3 puan):** Hatalı ya da boş girdi reddediliyor, silme sonrası uygulama hata vermiyor.

### Çapraz kriterler

- **Biçimli içeriğin güvenli gösterilmesi (10 puan):** Editör kullanılan alanların hepsinde içerik kaydediliyor, biçimiyle geri gösteriliyor ve zararlı kod çalışmıyor.
- **Yayın ve demo hesaplar (10 puan):** Vercel adresi giriş yapmadan açılıyor, iki demo hesap giriş sayfasında yazılı ve çalışıyor, veritabanı canlı ortamda çalışıyor, gizli anahtarlar kodda değil.
- **Farklılaştırıcı özellik ve tasarım (10 puan):** Kendi seçtiğiniz eğitim alanına uygun içerik ve en az bir ek özellik (ör. ödev takvimi, ders ilerleme göstergesi, geç teslim kuralı, ders içi yorum). Ek özellik menüden ya da ana sayfadan erişilebilir olmalıdır.

## Teslim ve zaman planı

Teslim, Vercel adresinin ödev olarak iletilmesidir. Göndermeden önce aşağıdaki listeyi kontrol edin.

- [ ] Vercel adresi gizli sekmede, giriş yapmadan açılıyor
- [ ] Demo öğretmen ve öğrenci hesapları giriş sayfasında yazılı ve canlı adreste çalışıyor
- [ ] Beş modülün dört işlevi de canlı adreste denendi
- [ ] Editör kullanılan altı alanın hepsinde içerik biçimiyle kaydediliyor ve gösteriliyor
- [ ] Öğrenci hesabıyla öğretmene ait sayfa ve API adresleri açıldığında erişim reddediliyor
- [ ] Gizli anahtarlar kodda değil, ortam değişkenlerinde
- [ ] Vercel adresini ödev olarak ilettim

### Önerilen zaman planı

İlk yayını erken yapın: boş bir uygulama bile olsa ilk 20 dakikada Vercel'e çıkarın.

| Dakika | İş |
| --- | --- |
| 0–20 | Planlama, çatı ve veri tabanı kurulumu, ilk Vercel yayını |
| 20–60 | Modül 1 — Üyelik ve roller |
| 60–110 | Modül 2 — Ders ve derse kayıt |
| 110–145 | Modül 3 — Ödev |
| 145–185 | Modül 4 — Teslim ve not |
| 185–205 | Modül 5 — Duyuru |
| 205–230 | Yetki ve güvenli gösterim kontrolü, demo veri, farklılaştırıcı özellik, son yayın |
| 230–240 | Tampon ve teslim kontrol listesi |
