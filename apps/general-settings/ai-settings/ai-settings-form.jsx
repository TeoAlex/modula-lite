import ClaimCredits from './settings-form/claim-credits';
import ButtonAction from './settings-form/button-action';
import { isAiDebugMode } from './aiSettings';

export default function AiSettingsForm() {
	return (
		<>
			<ClaimCredits />

			{isAiDebugMode() && <ButtonAction />}
		</>
	);
}
