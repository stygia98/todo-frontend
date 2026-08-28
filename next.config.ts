import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 폴리레포이므로 이 저장소를 워크스페이스 루트로 못박는다.
  // (부모 todo-project의 package-lock.json 때문에 Next가 루트를 잘못 추론하던 문제가
  //  원인이었다. 해당 파일은 제거됐지만, 재발 시 조용히 빌드 산출물이 어긋나므로 설정은 남긴다.)
  outputFileTracingRoot: path.join(__dirname),

  // distDir은 설정하지 않는다. Amplify는 빌드 출력이 .next여야 한다 (CLAUDE.md 3장)
};

export default nextConfig;
