const fs = require('fs');
const path = require('path');

const logPath = path.join(__dirname, 'frontend', 'log_backup.txt');
const content = fs.readFileSync(logPath, 'utf8');

// The tool output is in the "output" field of a JSON object
// We are looking for the view_file output that contains line 2444
const regex = /"output":"[\s\S]*?2444:[\s\S]*?"/;
const match = content.match(regex);

if (match) {
  console.log('FOUND IT!');
  fs.writeFileSync('extracted_code.txt', match[0], 'utf8');
} else {
  console.log('NOT FOUND');
}
