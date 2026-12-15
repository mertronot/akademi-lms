import bcrypt from "bcryptjs";
import {
  User,
  Course,
  CourseWeek,
  DiscussionMessage,
  Enrollment,
  Assignment,
  Submission,
  Announcement,
} from "./types";

export interface SeedDatabaseShape {
  users: User[];
  courses: Course[];
  courseWeeks: CourseWeek[];
  discussionMessages: DiscussionMessage[];
  enrollments: Enrollment[];
  assignments: Assignment[];
  submissions: Submission[];
  announcements: Announcement[];
}

export function createInitialSeedData(): SeedDatabaseShape {
  const demoPasswordHash = bcrypt.hashSync("Demo1234", 10);
  const now = new Date();

  const plusDays = (days: number) =>
    new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
  const minusDays = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

  const users: User[] = [
    {
      id: "usr-teacher-demo",
      name: "Doç. Dr. Ahmet Yılmaz (Demo Öğretmen)",
      email: "ogretmen@demo.com",
      passwordHash: demoPasswordHash,
      role: "teacher",
      about:
        "<p><strong>Yazılım Mühendisliği ve Yapay Zekâ Akademisi</strong> koordinatörü. Modern web mimarileri, bulut bilişim ve büyük dil modelleri üzerine dersler vermektedir.</p><ul><li>Araştırma Alanları: Dağıtık Sistemler, Web Teknolojileri, Üretken Yapay Zekâ</li><li>Ofis Saatleri: Salı &amp; Perşembe 14:00 - 16:00</li></ul>",
      createdAt: minusDays(30),
    },
    {
      id: "usr-student-demo",
      name: "Zeynep Kaya (Demo Öğrenci)",
      email: "ogrenci@demo.com",
      passwordHash: demoPasswordHash,
      role: "student",
      about:
        "<p>Bilgisayar ve Öğretim Teknolojileri 3. sınıf öğrencisi. <strong>Full-Stack Web Geliştirme</strong> ve <em>Yapay Zekâ destekli eğitim araçları</em> üzerine projeler geliştiriyorum.</p>",
      createdAt: minusDays(25),
    },
    {
      id: "usr-student-2",
      name: "Mert Demir",
      email: "mert@demo.com",
      passwordHash: demoPasswordHash,
      role: "student",
      about:
        "<p>Veri bilimi ve Python programlama meraklısı öğrenci. Açık kaynak topluluklarında aktif rol alıyorum.</p>",
      createdAt: minusDays(20),
    },
    {
      id: "usr-student-3",
      name: "Elif Şahin",
      email: "elif@demo.com",
      passwordHash: demoPasswordHash,
      role: "student",
      about:
        "<p>Kullanıcı deneyimi (UX) ve modern ön yüz teknolojileri (React, Next.js) ile ilgileniyorum.</p>",
      createdAt: minusDays(15),
    },
  ];

  const courses: Course[] = [
    {
      id: "crs-nextjs-101",
      title: "BTÖ-303 Modern Web Mimarisi ve Next.js Geliştirme",
      shortDescription:
        "React Server Components, App Router, sunucu taraflı yetkilendirme, bulut veri tabanları ve Vercel dağıtımı.",
      content: `<h2>Dersin Amacı ve Genel Bilgiler</h2>
<p>Bu derste modern web uygulamalarının uçtan uca geliştirilmesi, <strong>Next.js App Router</strong> mimarisi, güvenli kimlik doğrulama ve bulut veri tabanı entegrasyonu ele alınmaktadır.</p>
<h3>Değerlendirme Ölçütleri</h3>
<ul>
  <li><strong>Haftalık Uygulama Ödevleri:</strong> %60</li>
  <li><strong>Dönem Sonu Canlı Vercel Projesi:</strong> %40</li>
</ul>
<p>Sol taraftaki <strong>Haftalık Konu Ağacı</strong> menüsünü kullanarak haftalar ve konular arasında geçiş yapabilir, ders notlarını geniş ekranda okuyabilirsiniz.</p>`,
      teacherId: "usr-teacher-demo",
      createdAt: minusDays(28),
    },
    {
      id: "crs-ai-llm-202",
      title: "YZ-202 Uygulamalı Yapay Zekâ ve Büyük Dil Modelleri",
      shortDescription:
        "Prompt mühendisliği, RAG mimarileri, vektör veri tabanları ve eğitim teknolojilerinde yapay zekâ ajanları.",
      content: `<h2>Uygulamalı Yapay Zekâ Ders Özeti</h2>
<p>Bu ders kapsamında büyük dil modellerinin (LLM) çalışma prensipleri ve eğitim yazılımlarına entegrasyonu incelenmektedir. Sol menüdeki haftalık ağaç yapısından tüm ders notlarına ulaşabilirsiniz.</p>`,
      teacherId: "usr-teacher-demo",
      createdAt: minusDays(21),
    },
    {
      id: "crs-python-data-305",
      title: "VB-305 Python ile Veri Bilimi ve Algoritma Tasarımı",
      shortDescription:
        "Veri analizi, Pandas, görselleştirme teknikleri ve temel makine öğrenmesi algoritmalarına giriş.",
      content: `<h2>Python ile Veri Bilimi</h2>
<p>Bu derste gerçek dünya veri kümeleri üzerinde temizleme, keşifsel veri analizi (EDA) ve istatistiksel modelleme çalışmaları yürütülecektir.</p>`,
      teacherId: "usr-teacher-demo",
      createdAt: minusDays(14),
    },
  ];

  const courseWeeks: CourseWeek[] = [
    {
      id: "wk-nextjs-1a",
      courseId: "crs-nextjs-101",
      weekNumber: 1,
      title: "1.1 Next.js App Router ve Klasör Tabanlı Rotalama",
      notes: `<h2>Next.js App Router Mimarisine Giriş</h2>
<p>Next.js 14 ile birlikte gelen <strong>App Router</strong> (<code>src/app</code> dizini), dosya sistemi tabanlı yönlendirmeyi (file-system routing) sunucu merkezli bir mimariyle birleştirir.</p>

<div data-youtube-video><iframe src="https://www.youtube.com/embed/wm5gMKuwSYk" width="640" height="360" allowfullscreen="true" frameborder="0"></iframe></div>

<h3>Temel Dosya Sözleşmeleri</h3>
<ul>
  <li><code>page.tsx</code>: Bir rotanın kullanıcıya açılan benzersiz arayüzünü tanımlar (Örn: <code>src/app/dersler/page.tsx</code> → <code>/dersler</code>).</li>
  <li><code>layout.tsx</code>: Alt rotalar arasında paylaşılan ve sayfa geçişlerinde yeniden render edilmeyen ortak kabuğu (menü, üst bilgi) tanımlar.</li>
  <li><code>route.ts</code>: Sunucu taraflı HTTP API uç noktalarını (<code>GET</code>, <code>POST</code>, <code>PUT</code>, <code>DELETE</code>) tanımlar.</li>
</ul>
<blockquote><strong>Önemli İpucu:</strong> Dinamik rotalar köşeli parantez ile tanımlanır. Örneğin <code>src/app/dersler/[id]/page.tsx</code> dosyası <code>params.id</code> üzerinden ilgili dersin kimliğini alır.</blockquote>`,
      createdAt: minusDays(27),
    },
    {
      id: "wk-nextjs-1b",
      courseId: "crs-nextjs-101",
      weekNumber: 1,
      title: "1.2 Sunucu ve İstemci Bileşenleri (SSR vs CSR)",
      notes: `<h2>React Server Components (RSC) ve İstemci Bileşenleri</h2>
<p>App Router mimarisinde tüm bileşenler varsayılan olarak <strong>Sunucu Bileşeni (Server Component)</strong> olarak çalışır. Bu sayede veri tabanı sorguları doğrudan sunucuda güvenli biçimde yürütülür.</p>
<h3>Ne Zaman Hangisi Kullanılmalı?</h3>
<ol>
  <li><strong>Sunucu Bileşenleri (Varsayılan):</strong> Veri tabanından doğrudan veri okuma, gizli ortam değişkenlerine (<code>process.env.DATABASE_URL</code>) erişim ve tarayıcıya sıfır JS yükü göndermek için kullanılır.</li>
  <li><strong>İstemci Bileşenleri (<code>"use client"</code>):</strong> <code>useState</code>, <code>useEffect</code>, form etkileşimleri ve TipTap gibi zengin metin editörlerini çalıştırmak için dosyanın ilk satırına <code>"use client"</code> eklenir.</li>
</ol>
<p>Detaylı bilgi için <a href="https://nextjs.org/docs/app/building-your-application/rendering/server-components" target="_blank" rel="noopener noreferrer nofollow">Next.js Resmi Belgeleri</a> sayfasını inceleyebilirsiniz.</p>`,
      createdAt: minusDays(26),
    },
    {
      id: "wk-nextjs-2a",
      courseId: "crs-nextjs-101",
      weekNumber: 2,
      title: "2.1 Bulut Veri Tabanı (PostgreSQL / Neon / Supabase) Bağlantısı",
      notes: `<h2>Bulut PostgreSQL ve Ortam Değişkenleri</h2>
<p>Vercel gibi sunucusuz (serverless) platformlarda yerel dosya sistemi kalıcı değildir. Bu nedenle canlı ortamda <strong>Neon</strong> veya <strong>Supabase</strong> gibi bulut tabanlı bir PostgreSQL veri tabanı kullanılır.</p>
<ul>
  <li>Bağlantı adresi kesinlikle kaynak koda yazılmaz; <code>.env</code> dosyasında <code>DATABASE_URL</code> olarak saklanır.</li>
  <li>Sunucu tarafında <code>pg.Pool</code> kullanılarak bağlantı havuzu oluşturulur.</li>
</ul>
<pre><code>const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});</code></pre>`,
      createdAt: minusDays(20),
    },
    {
      id: "wk-nextjs-2b",
      courseId: "crs-nextjs-101",
      weekNumber: 2,
      title: "2.2 İlişkisel Tablo Tasarımı ve Cascade (Kademeli Silme)",
      notes: `<h2>İlişkisel Bütünlük ve ON DELETE CASCADE</h2>
<p>Beş modüllü bir e-öğrenme sisteminde bir ders silindiğinde o derse bağlı haftalık notların, ödevlerin, teslimlerin ve duyuruların yetim (orphan) kalmaması gerekir.</p>
<ul>
  <li>PostgreSQL tablolarında <code>REFERENCES bto303_courses(id) ON DELETE CASCADE</code> tanımı kullanılarak ana kayıt silindiğinde bağlı alt kayıtların otomatik temizlenmesi sağlanır.</li>
  <li>Bu sayede silme işlemleri sonrasında uygulamada kırık bağlantı veya çalışma zamanı hatası oluşmaz.</li>
</ul>`,
      createdAt: minusDays(19),
    },
    {
      id: "wk-nextjs-3a",
      courseId: "crs-nextjs-101",
      weekNumber: 3,
      title: "3.1 Sunucu Taraflı Rol Yetkilendirme (RBAC) ve JWT Çerezler",
      notes: `<h2>Sunucu Taraflı Yetki Denetimi</h2>
<p>Bir sayfanın veya butonun kullanıcı arayüzünde gizlenmiş olması güvenlik sağlamaz. Öğrenci hesabıyla öğretmene özel bir sayfanın (ör. <code>/uyeler</code> veya <code>/dersler/yeni</code>) ya da API adresinin doğrudan çağrılması sunucuda reddedilmelidir.</p>
<ol>
  <li>Kullanıcı giriş yaptığında <code>jose</code> kütüphanesi ile imzalanan JWT jetonu <code>HttpOnly</code> çerez olarak tarayıcıya tanımlanır.</li>
  <li>Her API ve sayfa isteğinde çerez doğrulanır ve kullanıcının güncel rolü veri tabanından kontrol edilir.</li>
  <li>Yetkisiz erişimlerde <code>403 Forbidden</code> yanıtı döndürülür.</li>
</ol>`,
      createdAt: minusDays(13),
    },
    {
      id: "wk-nextjs-3b",
      courseId: "crs-nextjs-101",
      weekNumber: 3,
      title: "3.2 Biçimli Metin Editörü ve XSS Koruması (HTML Sanitization)",
      notes: `<h2>Biçimli İçeriğin Güvenli Gösterilmesi (XSS Önleme)</h2>
<p>Kullanıcıların zengin metin editörüyle (TipTap) girdiği HTML içerikler başka kullanıcılara gösterilirken <strong>Cross-Site Scripting (XSS)</strong> riski taşır.</p>
<blockquote>Saldırganın <code>&lt;script&gt;alert(1)&lt;/script&gt;</code> veya <code>&lt;img src=x onerror=alert(1)&gt;</code> gibi zararlı kodlar çalıştırmasını engellemek için hem kayıt hem gösterim aşamasında <strong>allowlist (izinli etiket listesi)</strong> tabanlı temizleme uygulanır.</blockquote>
<ul>
  <li>İzin verilen etiketler: <code>p, strong, em, u, h2, h3, ul, ol, li, blockquote, code, pre, a</code></li>
  <li>İzin verilen bağlantı protokolleri: <code>http, https, mailto</code> (<code>javascript:</code> bağlantıları otomatik silinir).</li>
</ul>`,
      createdAt: minusDays(12),
    },
    {
      id: "wk-ai-1",
      courseId: "crs-ai-llm-202",
      weekNumber: 1,
      title: "1.1 Transformer Mimarisi, Tokenizasyon ve Prompt Mühendisliği",
      notes: `<h2>Büyük Dil Modellerinin Temelleri</h2>
<p>Büyük dil modelleri metinleri <em>token</em> adı verilen alt-kelime birimlerine ayırarak olasılıksal dağılım üzerinden bir sonraki token'ı tahmin eder.</p>
<ul>
  <li><strong>Zero-shot &amp; Few-shot Prompting:</strong> Modele örnek çiftler vererek çıktı formatını yönlendirme.</li>
  <li><strong>System Prompt:</strong> Modelin rolünü, sınırlarını ve güvenlik kurallarını belirleyen temel yönerge.</li>
</ul>`,
      createdAt: minusDays(19),
    },
    {
      id: "wk-ai-2",
      courseId: "crs-ai-llm-202",
      weekNumber: 2,
      title: "2.1 Retrieval-Augmented Generation (RAG) ve Vektör Arama",
      notes: `<h2>RAG Akışı Tasarımı</h2>
<p>Kurumsal veya ders içi dokümanlar üzerinde doğru yanıt üretmek için dokümanlar parçalara (chunk) ayrılır ve <strong>Embedding</strong> vektörlerine dönüştürülür.</p>
<ol>
  <li>Kullanıcı sorusu vektöre çevrilir.</li>
  <li>Kosinüs benzerliği (Cosine Similarity) ile en yakın ders notu parçaları bulunur.</li>
  <li>Bulunan parçalar bağlam (context) olarak LLM'e iletilir.</li>
</ol>`,
      createdAt: minusDays(12),
    },
    {
      id: "wk-py-1",
      courseId: "crs-python-data-305",
      weekNumber: 1,
      title: "1.1 NumPy ve Pandas ile Vektörel Veri Analizi",
      notes: `<h2>Veri Çerçeveleri (DataFrame)</h2>
<p>Python'da büyük veri kümeleri üzerinde döngüler yerine <code>NumPy</code> ve <code>Pandas</code> vektörel işlemleri kullanılarak yüksek performanslı analiz yapılır.</p>`,
      createdAt: minusDays(10),
    },
  ];

  const enrollments: Enrollment[] = [
    {
      id: "enr-1",
      courseId: "crs-nextjs-101",
      studentId: "usr-student-demo",
      status: "approved",
      createdAt: minusDays(24),
    },
    {
      id: "enr-2",
      courseId: "crs-ai-llm-202",
      studentId: "usr-student-demo",
      status: "approved",
      createdAt: minusDays(18),
    },
    {
      id: "enr-3",
      courseId: "crs-nextjs-101",
      studentId: "usr-student-2",
      status: "approved",
      createdAt: minusDays(19),
    },
    {
      id: "enr-4",
      courseId: "crs-nextjs-101",
      studentId: "usr-student-3",
      status: "pending",
      createdAt: minusDays(2),
    },
    {
      id: "enr-5",
      courseId: "crs-python-data-305",
      studentId: "usr-student-2",
      status: "pending",
      createdAt: minusDays(1),
    },
  ];

  const assignments: Assignment[] = [
    {
      id: "asg-critical-1",
      courseId: "crs-ai-llm-202",
      title: "Acil Uygulama: Prompt Injection Savunma ve Güvenlik Testi",
      description: `<h3>Kritik Ödev Yönergesi</h3>
<p>Geliştirdiğiniz yapay zekâ asistanına yönelik <strong>Prompt Injection</strong> saldırılarını engelleyen bir filtreleme katmanı tasarlayın:</p>
<ul>
  <li>Kullanıcı girdisi ile sistem yönergesini (System Prompt) birbirinden ayırın.</li>
  <li>En az 3 farklı saldırı senaryosunu ve savunma çıktısını biçimli metin olarak raporlayın.</li>
</ul>`,
      dueDate: plusDays(2),
      maxScore: 100,
      createdAt: minusDays(3),
    },
    {
      id: "asg-nextjs-auth",
      courseId: "crs-nextjs-101",
      title: "Ödev 1: Sunucu Taraflı Rol Yetkilendirme ve Güvenli Editör",
      description: `<h3>Ödev Yönergesi</h3>
<p>Geliştirdiğiniz web uygulamasında aşağıdaki güvenlik gereksinimlerini karşılayan bir mimari kurunuz:</p>
<ol>
  <li><strong>Sunucu Taraflı Denetim:</strong> Öğrenci rolündeki bir kullanıcının öğretmene özel API uç noktalarına erişimini <code>403 Forbidden</code> ile reddedin.</li>
  <li><strong>XSS Koruması:</strong> Biçimli metin editöründen gelen HTML çıktısını güvenli etiket listesiyle (allowlist) süzün.</li>
</ol>
<p>Teslim yanıtınızda kullandığınız kütüphaneleri ve mimari kararlarınızı <strong>biçimli metin</strong> olarak açıklayınız.</p>`,
      dueDate: plusDays(7),
      maxScore: 100,
      createdAt: minusDays(12),
    },
    {
      id: "asg-nextjs-db",
      courseId: "crs-nextjs-101",
      title: "Ödev 2: Bulut Veri Tabanı Şeması ve İlişkisel Silme (Cascade)",
      description: `<h3>Veri Tabanı Tasarımı Ödevi</h3>
<p>Beş modüllü e-öğrenme ortamı için tablo ilişkilerini kurgulayın:</p>
<ul>
  <li>Bir ders silindiğinde derse ait ödevlerin, kayıtların ve duyuruların yetim (orphan) kalmamasını sağlayın.</li>
  <li>Bağlantı dizgesini (<code>DATABASE_URL</code>) ortam değişkenlerinden okuyun.</li>
</ul>`,
      dueDate: plusDays(14),
      maxScore: 100,
      createdAt: minusDays(5),
    },
    {
      id: "asg-nextjs-past",
      courseId: "crs-nextjs-101",
      title: "Ödev 0: Geliştirme Ortamı ve Git Kurulum Raporu (Süresi Geçmiş Örnek)",
      description: `<p>Yerel geliştirme ortamınızın (Node.js, VS Code ve Vercel CLI) kurulum adımlarını özetleyen kısa bir hazırlık ödevidir. <em>(Son teslim tarihi geçmiş ödev davranışını test etmek için örnek kayıt.)</em></p>`,
      dueDate: minusDays(3),
      maxScore: 50,
      createdAt: minusDays(20),
    },
    {
      id: "asg-ai-rag",
      courseId: "crs-ai-llm-202",
      title: "Proje 1: Eğitim İçerikleri İçin Akıllı Soru-Cevap Tasarımı",
      description: `<h3>Proje Açıklaması</h3>
<p>Bir dersin ders notlarını kaynak alarak öğrencilerin sorularını yanıtlayan bir <strong>RAG (Retrieval-Augmented Generation)</strong> akışı tasarlayın.</p>
<ul>
  <li>Parçalama (Chunking) stratejinizi belirtin.</li>
  <li>Halüsinasyonu önlemek için sistem yönergesinde (System Prompt) hangi kısıtları kullandığınızı listeleyin.</li>
</ul>`,
      dueDate: plusDays(10),
      maxScore: 100,
      createdAt: minusDays(8),
    },
  ];

  const submissions: Submission[] = [
    {
      id: "sub-demo-1",
      assignmentId: "asg-nextjs-auth",
      studentId: "usr-student-demo",
      content: `<h3>Sunucu Yetkilendirme ve XSS Koruması Çözümüm</h3>
<p>Bu ödev kapsamında aşağıdaki güvenlik katmanlarını uyguladım:</p>
<ul>
  <li><strong>JWT &amp; HttpOnly Cookie:</strong> Oturum bilgisi <code>jose</code> kütüphanesiyle imzalanarak HttpOnly çerezde saklandı.</li>
  <li><strong>HTML Sanitization:</strong> <code>sanitize-html</code> kullanılarak tüm <code>&lt;script&gt;</code> etiketleri ve <code>onerror</code> öznitelikleri hem kayıt hem gösterim aşamasında temizlendi.</li>
</ul>
<p>Detaylı dokümantasyon bağlantısı: <a href="https://owasp.org/www-community/attacks/xss/" target="_blank" rel="noopener noreferrer nofollow">OWASP XSS Prevention</a></p>`,
      score: 95,
      feedback: `<p><strong>Harika çalışma Zeynep!</strong> Hem sunucu taraflı rol denetimini hem de <em>allowlist</em> tabanlı HTML temizleme katmanını çok temiz açıklamışsın.</p><ul><li>Artı Puan: HttpOnly çerez kullanımı</li><li>Küçük Öneri: Bağlantılarda <code>rel="noopener noreferrer"</code> eklemeyi unutma.</li></ul>`,
      submittedAt: minusDays(4),
      gradedAt: minusDays(2),
    },
    {
      id: "sub-demo-2",
      assignmentId: "asg-ai-rag",
      studentId: "usr-student-demo",
      content: `<h3>RAG Mimarisi Tasarım Yanıtım</h3>
<p>Ders içeriklerini <strong>512 token</strong> büyüklüğünde ve %15 örtüşmeli (overlap) parçalara ayırarak indeksledim.</p>
<ol>
  <li>Sorgu geldiğinde en yakın 4 içerik parçası getirilir.</li>
  <li>Model yalnızca verilen bağlamdan yanıt üretmeye zorlanır.</li>
</ol>`,
      score: null,
      feedback: "",
      submittedAt: minusDays(1),
      gradedAt: null,
    },
  ];

  const announcements: Announcement[] = [
    {
      id: "ann-1",
      courseId: "crs-nextjs-101",
      authorId: "usr-teacher-demo",
      title: "Vercel Canlı Yayın ve Ortam Değişkenleri Kontrol Listesi",
      content: `<p>Merhaba arkadaşlar,</p>
<p>Uygulamalarınızı <strong>Vercel</strong> üzerine taşırken aşağıdaki adımları kontrol etmeyi unutmayın:</p>
<ul>
  <li><code>DATABASE_URL</code> ve <code>JWT_SECRET</code> değişkenlerini Vercel proje ayarlarına (Environment Variables) ekleyin.</li>
  <li>Gizli sekmede giriş sayfasını açarak <strong>Demo Öğretmen</strong> ve <strong>Demo Öğrenci</strong> hesaplarının çalıştığını doğrulayın.</li>
</ul>`,
      createdAt: minusDays(1),
    },
    {
      id: "ann-2",
      courseId: "crs-ai-llm-202",
      authorId: "usr-teacher-demo",
      title: "RAG Projesi İçin Örnek Veri Kümesi Yayınlandı",
      content: `<p>Proje 1 kapsamında kullanabileceğiniz örnek ders notları veri kümesi ders sayfasına eklenmiştir. Teslimlerinizi <em>biçimli metin editörü</em> ile başlık ve listeler kullanarak yapılandırmanız beklenmektedir.</p>`,
      createdAt: minusDays(3),
    },
    {
      id: "ann-3",
      courseId: "crs-nextjs-101",
      authorId: "usr-teacher-demo",
      title: "BTÖ-303 Modern Web Mimarisi Dersine Hoş Geldiniz!",
      content: `<p>Yeni dönemimizin ilk haftasında <strong>Next.js App Router</strong> ve beş modüllü e-öğrenme mimarisini inceleyeceğiz. Tüm öğrencilerimize başarılı bir dönem dilerim!</p>`,
      createdAt: minusDays(10),
    },
  ];

  const discussionMessages: DiscussionMessage[] = [
    {
      id: "dsc-1",
      courseId: "crs-nextjs-101",
      weekId: "wk-nextjs-1a",
      authorId: "usr-student-demo",
      authorName: "Zeynep Kaya (Demo Öğrenci)",
      authorRole: "student",
      content: `<p>Hocam merhaba, <code>layout.tsx</code> ile <code>template.tsx</code> arasındaki temel fark nedir? Sayfa geçişlerinde state'in sıfırlanmasını nasıl kontrol edebiliriz?</p>`,
      parentId: null,
      isVisible: true,
      createdAt: minusDays(5),
    },
    {
      id: "dsc-2",
      courseId: "crs-nextjs-101",
      weekId: "wk-nextjs-1a",
      authorId: "usr-teacher-demo",
      authorName: "Doç. Dr. Ahmet Yılmaz (Demo Öğretmen)",
      authorRole: "teacher",
      content: `<p>Harika bir soru Zeynep! <code>layout.tsx</code> rotalar arasında geçiş yapıldığında DOM durumunu korur ve yeniden mount edilmez. Eğer her sayfa geçişinde yeni bir instance oluşturmak (örneğin sayfa giriş animasyonu veya formu sıfırlamak) istiyorsan <code>template.tsx</code> kullanmalısın.</p>`,
      parentId: "dsc-1",
      isVisible: true,
      createdAt: minusDays(4),
    },
    {
      id: "dsc-3",
      courseId: "crs-nextjs-101",
      weekId: "wk-nextjs-1a",
      authorId: "usr-student-2",
      authorName: "Mert Demir",
      authorRole: "student",
      content: `<p>Ders videosundaki YouTube bağlantısı çok faydalı oldu, teşekkürler hocam!</p>`,
      parentId: null,
      isVisible: true,
      createdAt: minusDays(3),
    },
    {
      id: "dsc-4",
      courseId: "crs-nextjs-101",
      weekId: "wk-nextjs-1a",
      authorId: "usr-student-3",
      authorName: "Elif Şahin",
      authorRole: "student",
      content: `<p>Konu dışı bir soru sormuştum, öğretmenim yanıtladıktan sonra bu mesajı kapattı.</p>`,
      parentId: null,
      isVisible: false, // Öğretmenin kapattığı mesaj örneği
      createdAt: minusDays(2),
    },
  ];

  return {
    users,
    courses,
    courseWeeks,
    discussionMessages,
    enrollments,
    assignments,
    submissions,
    announcements,
  };
}
