# BFCAI API (.NET 10, Clean Architecture)

API جديدة بتحلّ محل مشروع الـ MVC (`Banha UniverCity/`) وبنفس اللوجيك. الفرونت بتاعها موجود في `../frontend`.

## التشغيل محليًا

الـ API في الـ Development بتستخدم **نفس داتابيز الـ MVC المحلية** (`DESKTOP-2MO8HKE\OM` / `BFCAI` بـ Windows Authentication) من `appsettings.Development.json`.
أول ما تشتغل بتعمل لوحدها:
1. **تجهيز الداتابيز:** لو الداتابيز معمولة من الـ MVC بتتربط تلقائي (بيتعلّم على الـ Baseline إنه اتنفّذ)، وبعدها بيتنفّذ الـ Migrations الجديدة بس. ولو مش موجودة بتتعمل من الأول.
2. **الداتا التجريبية (Seeding):** مرة واحدة بس. بتضيف داتا لكل الأجزاء ومش بتغيّر الداتا الموجودة.

```bash
# تشغيل الـ API  ->  http://localhost:5151   (Scalar UI: http://localhost:5151/scalar)
dotnet run --project src/BFCAI.Api --launch-profile http

# Tests
dotnet test
```

**لو اسم السيرفر عندك مختلف** غيّر `ConnectionStrings:DefaultConnection` في `appsettings.Development.json`، أو من غير ما تعدّل الملف:

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Data Source=.;Initial Catalog=BFCAI;Integrated Security=True;TrustServerCertificate=True" --project src/BFCAI.Api
```

**بـ Docker بدل SQL Server المحلي:** شغّل `docker compose up -d`، وبعدين:

```bash
ConnectionStrings__DefaultConnection="Server=localhost,1433;Database=BFCAI;User Id=sa;Password=Bfcai_Dev_Pass123;TrustServerCertificate=True" dotnet run --project src/BFCAI.Api --launch-profile http
```

الإعدادات `Database:MigrateOnStartup` و `Database:SeedDemoData` (شغالين في الـ Development بس). Redis مش إجباري: من غيره الكاش بيتقفل والـ API بتشتغل عادي.

### الحسابات الجاهزة (من الـ Seeding)
الباسورد للكل: **`Bfcai@123`**

| الدور | الإيميل | فيه إيه |
|---|---|---|
| Admin | `admin@bfcai.com` | كل شاشات الأدمن |
| Instructor | `instructor@bfcai.com` | 3 كورسات بالمنهج والفيديوهات والواجبات والكويزات والامتحانات، وتسليمات طلاب مستنية تصحيح (منها متأخرة)، ونتايج امتحانات |
| Student | `student@bfcai.com` | مسجّل في 3 كورسات (Progress ‏50% في Angular)، وامتحان Midterm مفتوح لسه ماتحلّش، وواجب متصحح وواجب مستني، وكورس في السلة، وفيدباك من المحاضرين |

وكمان: `sara.instructor@bfcai.com` (محاضرة تانية) والطلاب `ahmed@` و `mona@` و `youssef@` و `nour@bfcai.com`، بنفس الباسورد.
الداتا التانية: 4 أقسام، و3 تراكات، و6 كورسات، وجداول، وأحداث، و3 Communities فيها بوستات وكومنتات وردود وReactions.
التواريخ بتتحسب من يوم الـ Seeding، فالامتحان المفتوح والـ Deadline اللي عدّى بيفضلوا منطقيين.

| المتطلب | الإصدار |
|---|---|
| .NET SDK | 10.0 |
| dotnet-ef | `dotnet tool install -g dotnet-ef --version 10.0.15` |
| Docker | لـ SQL Server و Redis |

**الأدمن القديم (من الـ Seed الأصلي):** `Admin@gmail.com` / `Admin@123`

## الإعدادات والأسرار

`appsettings.Development.json` فيه قيم تطوير محلية بس (باسورد SQL الخاص بـ docker-compose ومفتاح JWT للتطوير).
أي سر حقيقي **ممنوع يتكتب في الريبو**؛ استخدم `user-secrets` أو Environment Variables:

```bash
cd src/BFCAI.Api
dotnet user-secrets init
dotnet user-secrets set "Stripe:SecretKey" "sk_test_..."
dotnet user-secrets set "Jwt:Key" "<random string of 32+ chars>"
```

في الـ Production بتتحط كـ Environment Variables: `Stripe__SecretKey`, `Jwt__Key`, `ConnectionStrings__DefaultConnection`, `ConnectionStrings__Redis`.

## استخدام داتابيز موجودة من مشروع الـ MVC

الـ Schema متطابقة 100% مع الـ MVC (اتأكدنا بمقارنة الجداول والأعمدة والـ FKs والـ Indexes). في الـ Development ده بيحصل **تلقائي** وقت التشغيل. في أي بيئة تانية شغّل السكربت ده **مرة واحدة** على الداتابيز القديمة:

```bash
sqlcmd -S <server> -d <db> -I -i docs/database/attach-existing-database.sql
dotnet ef database update --project src/BFCAI.Infrastructure --startup-project src/BFCAI.Api
```

ده بيضيف الجداول والأعمدة الجديدة بس (`RefreshTokens` و `StudentVideoProgresses` و `SortOrder`)، والداتا كلها بتفضل زي ما هي، والـ MVC بيفضل شغّال عليها.

**الملفات المرفوعة:** انسخ فولدرات `Covers`, `videos`, `assignments`, `uploads` من `Banha UniverCity/wwwroot` لـ `src/BFCAI.Api/wwwroot`، أو غيّر `Storage:RootPath` بحيث يشاور على المكان بتاعها.

## اقرأ كمان

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): الطبقات وقواعدها.
- [docs/ADD-A-FEATURE.md](docs/ADD-A-FEATURE.md): خطوات إضافة Feature جديدة.
