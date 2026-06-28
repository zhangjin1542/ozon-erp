# Ozon ERP — Vercel 部署指南

## 一、部署前准备

### 1. 需要一个 GitHub 账号
将代码推送到 GitHub 仓库，Vercel 会自动部署。

### 2. 需要一个 PostgreSQL 数据库（二选一）

**方案 A：Vercel Postgres（推荐）**
- 在 Vercel 项目设置 → Storage → 创建 Postgres
- 免费 256MB，足够 MVP 使用

**方案 B：Supabase（推荐免费方案）**
- 注册 https://supabase.com
- 创建项目 → 获取 DATABASE_URL
- 免费 500MB，比 Vercel Postgres 更大

---

## 二、部署步骤

### Step 1：创建 GitHub 仓库
```bash
# 在 GitHub 新建仓库 "ozon-erp"，然后：
git remote add origin https://github.com/你的用户名/ozon-erp.git
git push -u origin main
```

### Step 2：Vercel 导入项目
1. 打开 https://vercel.com
2. 点击 "Import Project"
3. 选择 GitHub → 选择 ozon-erp 仓库
4. 框架自动识别为 Next.js

### Step 3：配置环境变量
在 Vercel 项目 Settings → Environment Variables 添加：

```
DATABASE_URL          = postgresql://...   (数据库连接串)
JWT_SECRET            = 随机字符串（至少32位）
NEXT_PUBLIC_APP_URL   = https://你的域名.vercel.app
```

### Step 4：运行数据库迁移
部署后，在 Vercel 项目设置中打开终端，运行：
```bash
npx prisma db push
npx prisma db seed
```

### Step 5：访问你的应用
https://你的项目名.vercel.app

---

## 三、本地开发的数据库迁移

如果数据库换了，先在本地 .env 更新 DATABASE_URL，然后：
```bash
npx prisma db push
npx prisma db seed
```

---

## 四、JWT_SECRET 生成方法

```bash
# Linux/Mac
openssl rand -base64 32

# 或在线生成
# https://generate-secret.vercel.app/32
```
