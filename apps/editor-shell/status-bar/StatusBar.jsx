/**
 * Canvas status bar — document facts (left) + optional last history step and
 * undo/redo (right). Editors that show history in the top bar omit `history`.
 */
import { Fragment } from '@wordpress/element';
import { Icon } from '@wordpress/icons';
import HistoryJumpControl from './HistoryJumpControl';
import { redoIcon, undoIcon } from '../history/historyIcons';
import { getUndoRedoTitles } from '../history/undoRedoTitles';

/**
 * Editor history with the status bar's last-step control.
 *
 * @typedef {import('../history/editorHistory').EditorHistory & {
 *   lastStepLabel: string,
 *   stackVersion: number,
 * }} StatusBarHistory
 */

/**
 * @param {Object}                                           props
 * @param {string[]}                                         props.facts           Short document facts, already translated.
 * @param {StatusBarHistory|null}                            [props.history]       Omitted when the top bar shows history.
 * @param {{ status: string, errorMessage?: string }}        [props.saveStatus]    Required with `history`.
 * @param {{ heading: string, clearConfirmMessage: string }} [props.historyLabels] Required with `history`.
 */
export default function StatusBar({
	facts,
	history = null,
	saveStatus,
	historyLabels,
}) {
	return (
		<div
			className="modula-takeover__status-bar"
			role="status"
			aria-live="polite"
		>
			<div className="modula-takeover__status-bar-facts">
				{facts.map((fact, index) => (
					<Fragment key={`${index}-${fact}`}>
						{index > 0 ? (
							<span
								className="modula-takeover__status-bar-sep"
								aria-hidden="true"
							>
								·
							</span>
						) : null}
						<span className="modula-takeover__status-bar-fact">
							{fact}
						</span>
					</Fragment>
				))}
			</div>
			<span
				className="modula-takeover__status-bar-spacer"
				aria-hidden="true"
			/>
			{history ? (
				<StatusBarHistoryControls
					history={history}
					saveStatus={saveStatus}
					historyLabels={historyLabels}
				/>
			) : null}
		</div>
	);
}

/**
 * @param {Object}                                           props
 * @param {StatusBarHistory}                                 props.history
 * @param {{ status: string, errorMessage?: string }}        props.saveStatus
 * @param {{ heading: string, clearConfirmMessage: string }} props.historyLabels
 */
function StatusBarHistoryControls({ history, saveStatus, historyLabels }) {
	const { undoTitle, redoTitle } = getUndoRedoTitles(history);

	return (
		<div
			className="modula-takeover__status-bar-history"
			role="group"
			aria-label={historyLabels.heading}
		>
			<HistoryJumpControl
				history={history}
				saveStatus={saveStatus}
				labels={historyLabels}
			/>
			<button
				type="button"
				className="modula-takeover__status-bar-hbtn"
				aria-label={undoTitle}
				title={undoTitle}
				disabled={!history.canUndo}
				onClick={history.undo}
			>
				<Icon icon={undoIcon} size={15} />
			</button>
			<button
				type="button"
				className="modula-takeover__status-bar-hbtn"
				aria-label={redoTitle}
				title={redoTitle}
				disabled={!history.canRedo}
				onClick={history.redo}
			>
				<Icon icon={redoIcon} size={15} />
			</button>
		</div>
	);
}
