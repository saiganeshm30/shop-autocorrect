import { app } from './app.js';

const port = process.env.PORT || 3000; // hosting platforms set PORT
app.listen(port, () => console.log(`Running at http://localhost:${port}`));
