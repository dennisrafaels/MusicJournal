const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const app = require('./src/app');
const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`MusicJournal is listening on port ${port}.`);
});
