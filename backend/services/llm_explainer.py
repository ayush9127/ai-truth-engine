"""
LLM Explainer
- Generates human-readable chain-of-thought explanation from detection outputs
- Uses a fine-tuned or prompted LLaMA / Mistral model
- Produces structured forensic narrative + verdict
"""

import json
from typing import List
from transformers import AutoTokenizer, AutoModelForCausalLM, pipeline
import torch

from utils.logger import setup_logger
from services.fusion_engine import ModalityResult

logger = setup_logger(__name__)

SYSTEM_PROMPT = """You are a digital forensics AI expert. You analyze detection outputs from a 
multimodal deepfake detection system and explain the findings clearly to non-technical users.

Given structured detection results, you must:
1. Summarize what was analyzed
2. Explain what specific signals were detected and why they are suspicious
3. Provide a clear verdict
4. Suggest recommended actions

Be factual, clear, and non-alarmist. Use plain language."""


class LLMExplainer:
    def __init__(self, model_name: str = "mistralai/Mistral-7B-Instruct-v0.2"):
        self.pipeline = self._load_pipeline(model_name)

    def _load_pipeline(self, model_name: str):
        try:
            tokenizer = AutoTokenizer.from_pretrained(model_name)
            model = AutoModelForCausalLM.from_pretrained(
                model_name,
                torch_dtype=torch.float16,
                device_map="auto",
                load_in_4bit=True,   # QLoRA quantization
            )
            return pipeline(
                "text-generation",
                model=model,
                tokenizer=tokenizer,
                max_new_tokens=512,
                temperature=0.3,
                do_sample=True,
            )
        except Exception as e:
            logger.warning(f"LLM not loaded ({e}), using template-based fallback.")
            return None

    async def generate(
        self,
        modality_results: List[ModalityResult],
        fused_score: float,
        risk_level: str,
    ) -> dict:
        """
        Generate a structured explanation with chain-of-thought reasoning.
        Falls back to a template-based explanation if the LLM is unavailable.
        """
        if self.pipeline:
            return await self._llm_explanation(modality_results, fused_score, risk_level)
        return self._template_explanation(modality_results, fused_score, risk_level)

    async def _llm_explanation(self, results, score, risk):
        detection_summary = json.dumps(
            [{"modality": r.modality, "score": r.authenticity_score, "flags": r.flags}
             for r in results],
            indent=2
        )
        prompt = f"""<s>[INST] <<SYS>>{SYSTEM_PROMPT}<</SYS>>

Detection results for content submitted to the AI Truth Engine:
{detection_summary}

Overall Authenticity Score: {score}/100
Risk Level: {risk}

Please provide:
1. A brief summary of what was analyzed
2. Step-by-step reasoning about detected anomalies
3. A final verdict
4. Recommended user actions
[/INST]"""

        try:
            output = self.pipeline(prompt)[0]["generated_text"]
            # Strip the prompt prefix
            response = output[len(prompt):].strip()
            return {"type": "llm", "text": response}
        except Exception as e:
            logger.error(f"LLM generation failed: {e}")
            return self._template_explanation(results, score, risk)

    def _template_explanation(self, results, score: float, risk: str) -> dict:
        """Template-based explanation when LLM is unavailable."""
        analyzed = ", ".join(r.modality for r in results)
        all_flags = []
        for r in results:
            all_flags.extend(r.flags)

        verdict_map = {
            "LOW":    "The content appears to be authentic. No significant manipulation signals were detected.",
            "MEDIUM": "The content shows some suspicious characteristics. Manual review is recommended.",
            "HIGH":   "The content is highly likely to be manipulated or AI-generated. Do not trust without verification.",
        }

        reasoning = []
        for r in results:
            if r.flags:
                reasoning.append(f"In the {r.modality} analysis (score: {r.authenticity_score}/100): {'; '.join(r.flags)}")

        return {
            "type": "template",
            "summary": f"Content was analyzed across {len(results)} modalities: {analyzed}.",
            "reasoning_steps": reasoning if reasoning else ["No specific anomalies detected across analyzed modalities."],
            "verdict": verdict_map.get(risk, "Unable to determine authenticity."),
            "recommended_actions": self._get_recommendations(risk),
        }

    def _get_recommendations(self, risk: str) -> list:
        recommendations = {
            "LOW": [
                "Content appears safe to share.",
                "Continue monitoring for updates from trusted sources.",
            ],
            "MEDIUM": [
                "Verify the source of this content before sharing.",
                "Cross-reference with reputable news outlets.",
                "Check for original publication metadata.",
            ],
            "HIGH": [
                "Do NOT share this content without verification.",
                "Report to platform moderators if found on social media.",
                "Contact a cybersecurity professional if used in a legal or financial context.",
                "Preserve original file with metadata for forensic investigation.",
            ],
        }
        return recommendations.get(risk, ["Consult a digital forensics expert."])
