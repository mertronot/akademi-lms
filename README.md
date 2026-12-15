# AkademiLMS

**BTÖ-303 · Ara uygulama 5** · [Ders yönergesi](26-27-bto-303-ara-uygulama-5.md) · [Ders notları](docs/ders-notlari.md)

Öğretmen ve öğrenci görünümlerinde ders, ödev, duyuru, tartışma ve takvim akışlarını deneyin.

## İlk kurulum

Git, Node.js 24 LTS ve npm gerekir. Aşağıdaki komutları yeni bir klasör oluşturabileceğiniz bir terminalde çalıştırın.

```bash
git clone https://github.com/mertronot/bto303-ara-5.git
cd bto303-ara-5
npm ci
node setup.cjs
npm run dev
```

[Uygulamayı localhost üzerinde açın](http://localhost:3000). Sunucuyu durdurmak için **Ctrl+C** kullanın. Sonraki açılışlarda proje klasöründe yalnızca `npm run dev` çalıştırın.

## İlk deneme

Giriş sayfasındaki örnek hesaplardan birini seçin. Öğretmen olarak ders açabilir, öğrenci olarak katılım isteği gönderebilirsiniz. İki rolü birlikte sınamak için farklı tarayıcı profilleri kullanın.

Kurulum betiği yerel bir oturum anahtarı üretir. İlk açılışta `data/db.json` otomatik oluşur. Harici veritabanı gerekmez. Gömülü videolar internet bağlantısı kullanır.

## Ekran görüntüleri

### Öğretmen ana sayfası

![Öğretmen ana sayfası](docs/ekranlar/1.png)

### Dersler

![Dersler](docs/ekranlar/2.png)

---

Bu örnek, derste öğretmen bilgisayarında yapay zekâ desteğiyle geliştirildi. Ders yönergesi özgün ödev koşullarını içerir. Bu sürüm tek bilgisayarda yerel kullanım içindir. Bulut kurulumu gerekmez. Gerçek kişisel verileri ve gizli anahtarları depoya eklemeyin.
