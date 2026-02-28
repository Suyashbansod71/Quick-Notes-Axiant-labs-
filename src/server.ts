import "dotenv/config";
import app from "./app";

const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`Quick Notes API is running on port ${port}`);
});
