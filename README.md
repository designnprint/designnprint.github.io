# design_print__ — տպագրության կայք

Ստատիկ կայք (առանց սերվերի), որը հյուրընկալվում է **GitHub Pages**-ում։

## Ֆայլեր
- `index.html`, `app.js`, `style.css` — հանրային կայք (ապրանքներ, զամբյուղ, պրոմոկոդ, առաքում, վճարում)
- `admin.html`, `admin.js` — ադմին (`/admin.html`)
- `data.json` — բոլոր տվյալները (ապրանքներ, զեղչեր, վճարում, առաքում)
- `logo.jpg` — ձեր բնօրինակ լոգոն

## Տեղադրում
1. GitHub-ում ստեղծեք repository (օր.՝ `design_print`), վերբեռնեք բոլոր ֆայլերը։
2. Settings → Pages → Source՝ `Deploy from a branch`, branch `main`, folder `/ (root)`։
3. Կայքը կլինի `https://USERNAME.github.io/design_print/`։

## GitHub token
GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** →
- Repository access՝ միայն ձեր repo-ն
- Permissions → **Contents: Read and write**

Բացեք `/admin.html`, մուտքագրեք token-ը, `username/design_print` և branch `main`։
Token-ը պահվում է միայն ձեր դիտարկիչում (localStorage)։ Ոչ մեկի հետ չկիսվեք և token-ը երբեք չդնեք repo-ի մեջ։

## Ադմինում
- **Ապրանքներ**՝ նկար, անուն, գին, անհատական զեղչ %, կատեգորիա, առկայություն
- **Զեղչեր**՝ պրոմոկոդեր (%)
- **Վճարում / Առաքում**՝ տարբերակներ, գին, միացնել/անջատել
- Պահպանելուց հետո կայքը թարմացվում է 1–2 րոպեում

## Պատվերներ
Հաճախորդը լրացնում է զամբյուղը, պատվերի տեքստը պատճենվում է և բացվում է Instagram DM `design_print__`-ի մոտ։
