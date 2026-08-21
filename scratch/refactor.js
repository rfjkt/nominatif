const fs = require('fs');
const path = require('path');

const filesToUpdate = [
  'app/page.tsx',
  'app/dashboard/page.tsx',
  'app/api/template/route.ts',
  'app/api/settings/satuan/[id]/route.ts',
  'app/api/settings/satuan/route.ts',
  'app/api/settings/pajak/[id]/route.ts',
  'app/api/settings/pajak/route.ts',
  'app/api/export/[id]/route.ts',
  'app/api/events/[id]/upload/route.ts',
  'app/api/events/[id]/route.ts',
  'app/api/events/[id]/personil/route.ts',
  'app/api/events/route.ts'
];

for (const relPath of filesToUpdate) {
  const fullPath = path.join(__dirname, '..', relPath);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    
    // Replace import
    content = content.replace(
      /import\s+\{\s*getServerSession\s*\}\s+from\s+['"]next-auth['"];?/g,
      "import { getSession } from '@/lib/auth/session';"
    );
    
    // Remove import { authOptions } from ...
    content = content.replace(
      /import\s+\{\s*authOptions\s*\}\s+from\s+['"]@\/app\/api\/auth\/\[\.\.\.nextauth\]\/route['"];?\n?/g,
      ""
    );
    
    // Replace call
    content = content.replace(
      /await\s+getServerSession\(\s*authOptions\s*\)/g,
      "await getSession()"
    );
    
    fs.writeFileSync(fullPath, content);
    console.log(`✅ Updated ${relPath}`);
  } else {
    console.log(`⚠️  Not found ${relPath}`);
  }
}
