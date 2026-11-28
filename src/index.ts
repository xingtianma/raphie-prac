import { config } from "./config";
import { app } from "./app";

app.listen(config.PORT, () => console.log(`Listening on http://localhost:${config.PORT}`));