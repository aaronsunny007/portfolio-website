import { KIT } from './toolkit.js';

// A category contains groups of tools sharing exactly the same project list.
// Keep the names, usage notes, evidence types and repository links in the inventory.
const areas = [
  ['Languages', 'python typescript java go'],
  ['Data engineering', 'azure-databricks pyspark delta-lake unity-catalog powerbi dbt pandas'],
  ['Testing', 'pytest playwright vitest hypothesis go-test'],
  ['Models & training', 'pytorch transformers deberta scikit-learn bitsandbytes flower ray onnx onnxruntime'],
  ['Agents & retrieval', 'mcp langgraph langchain tavily pgvector faiss sentence-transformers bge rerank'],
  ['Evaluation & monitoring', 'mlflow langfuse opentelemetry prometheus grafana financebench finqa tatqa sec-edgar csic kappa wilson'],
  ['Model APIs & runtimes', 'anthropic llamacpp qwen gemini groq openai openai-compatible ollama llama'],
  ['Backend & storage', 'fastapi flask fastify spring-boot redis kafka zod alembic pydantic postgresql mysql sqlalchemy'],
  ['Cloud & delivery', 'docker docker-compose helm kind terraform github-actions github-pages huggingface-spaces'],
  ['Security & privacy', 'agentdojo coraza modsecurity crs juice-shop bcrypt pyotp cryptography nmap dnspython python-whois aif360'],
  ['Web & visualisation', 'react nextjs recharts tailwind threejs gsap vite lenis streamlit gradio'],
  ['Robotics & reasoning', 'ros gazebo opencv turtlesim tf bug2 qlearning protege owl hermit'],
];

export const skills = areas.map(([label, ids]) => {
  const rows=new Map();
  for(const id of ids.split(' ')){
    const tool = KIT.byId[id];
    const key = tool.uses.map(u=>u.project.slug).sort().join('/');
    if (!rows.has(key)) rows.set(key, { key, tools:[], projects:tool.uses.map(u=>u.project) });
    rows.get(key).tools.push(tool);
  }
  return { label, rows:[...rows.values()] };
});
export const toolCount = Object.keys(KIT.byId).length;
export const projectCount = new Set(Object.values(KIT.byId).flatMap(t=>t.uses.map(u=>u.project.slug))).size;
