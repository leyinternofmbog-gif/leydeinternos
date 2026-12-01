async function main() {
  const res = await fetch(process.env.REDCAP_API_URL, {
    method: "POST",
    body: new URLSearchParams({
      token: process.env.REDCAP_TOKEN_ENCUESTA || "",
      content: "project",
      format: "json",
    }),
  });
  const data = await res.json();
  console.log(res.status, data.project_id, data.project_title || data.error);
}

main().catch((e) => console.error(e.message));