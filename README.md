This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## 기능 문서

- [리뷰특가 분석 및 앱 미리보기](docs/time-sale-menu-analysis.md)

## Slack 검수 알림용 상세 링크

어드민 주소 뒤에 아래 경로를 붙인다. 예시 숫자는 검수 대상의 실제 ID로 바꾼다. 로그인 전 열면 인증 후 원래 링크로 돌아간다.

| 대상 | 경로 예시 |
| --- | --- |
| 회원 | `/user?userId=42` |
| 게시물 | `/contents?tabId=5&postId=91` |
| 샴푸실·기존 헤어컨설팅 댓글 또는 대댓글 | `/contents?tabId=5&postId=91&commentId=12` |
| v3 헤어컨설팅 답변 | `/contents?tabId=8&postId=91&answerId=12` |
| 이력서 | `/contents?tabId=3&postId=91&authorId=42` |

탭 번호는 0 빠른매칭 일반, 1 빠른매칭 프리미엄, 2 구인공고, 3 이력서, 4 모집공고, 5 샴푸실, 6 기존 헤어컨설팅, 7 리뷰특가, 8 v3 헤어컨설팅이다. 이력서는 작성자별 조회를 사용하므로 알림 생성 시 작성자 ID도 포함한다.
