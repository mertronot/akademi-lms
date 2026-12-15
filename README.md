# AkademiLMS

**BTÖ-303** · [Ders yönergesi](ders-yonergesi.md) · [Ders notları](docs/ders-notlari.md)

AkademiLMS, ders içeriklerinin, ödevlerin ve değerlendirmelerin yönetildiği bir öğrenme yönetim sistemidir. Öğretmenler ders açabilir, katılım taleplerini değerlendirebilir ve ödevlere geri bildirim verebilir. Öğrenciler ders materyallerine erişebilir, tartışmalara katılabilir ve teslim tarihlerini takvim üzerinden takip edebilir.

## İlk kurulum

Git, Node.js 24 LTS ve npm gerekir. Aşağıdaki komutları yeni bir klasör oluşturabileceğiniz bir terminalde çalıştırın.

```bash
git clone https://github.com/mertronot/akademi-lms.git
cd akademi-lms
npm ci
node setup.cjs
npm run dev
```

[Uygulamayı localhost üzerinde açın](http://localhost:3000). Sunucuyu durdurmak için **Ctrl+C** kullanın. Sonraki açılışlarda proje klasöründe yalnızca `npm run dev` çalıştırın.

## Kullanım

Giriş sayfasındaki örnek hesaplardan birini seçin. Öğretmen olarak ders açabilir, öğrenci olarak katılım isteği gönderebilirsiniz. İki rolü birlikte sınamak için farklı tarayıcı profilleri kullanın.

Kurulum betiği yerel bir oturum anahtarı üretir. İlk açılışta `data/db.json` otomatik oluşur. Harici veritabanı gerekmez. Gömülü videolar internet bağlantısı kullanır.

## Ekran görüntüleri

### Öğretmen ana sayfası

![Öğretmen ana sayfası](docs/ekranlar/1.png)

### Dersler

![Dersler](docs/ekranlar/2.png)

---

Bu sürüm, bulut hizmeti yapılandırması gerektirmeden yerel ortamda çalışır. Kişisel veriler ve gizli anahtarlar sürüm kontrolü dışında tutulmalıdır.
