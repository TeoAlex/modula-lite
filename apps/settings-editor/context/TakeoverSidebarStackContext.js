import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useState,
} from '@wordpress/element';

/** @typedef {{ title: string, groupedPaths: string[] }} SidebarNestedFrame */

const MAX_SIDEBAR_NEST_DEPTH = 32;

const TakeoverSidebarStackContext = createContext(null);

/**
 * Virtual nested levels inside the main settings sidebar (takeover + classic shell).
 * Auxiliary column stays separate.
 *
 * @param {Object}                    props
 * @param {import('react').ReactNode} props.children
 */
export function TakeoverSidebarStackProvider({ children }) {
	const [stack, setStack] = useState(
		/** @type {SidebarNestedFrame[]} */ ([])
	);

	const pushFrame = useCallback(
		/**
		 * @param {SidebarNestedFrame} frame
		 */
		(frame) => {
			if (
				!frame ||
				typeof frame.title !== 'string' ||
				!Array.isArray(frame.groupedPaths) ||
				frame.groupedPaths.length === 0
			) {
				return;
			}
			setStack((prev) => {
				if (prev.length >= MAX_SIDEBAR_NEST_DEPTH) {
					return prev;
				}
				const paths = frame.groupedPaths
					.map((p) => (typeof p === 'string' ? p.trim() : ''))
					.filter(Boolean);
				if (paths.length === 0) {
					return prev;
				}
				return [...prev, { title: frame.title.trim(), groupedPaths: paths }];
			});
		},
		[]
	);

	const popFrame = useCallback(() => {
		setStack((prev) => (prev.length === 0 ? prev : prev.slice(0, -1)));
	}, []);

	const clearStack = useCallback(() => {
		setStack([]);
	}, []);

	const value = useMemo(
		() => ({
			stack,
			stackDepth: stack.length,
			pushFrame,
			popFrame,
			clearStack,
		}),
		[stack, pushFrame, popFrame, clearStack]
	);

	return (
		<TakeoverSidebarStackContext.Provider value={value}>
			{children}
		</TakeoverSidebarStackContext.Provider>
	);
}

/**
 * @return {{
 *   stack: SidebarNestedFrame[],
 *   stackDepth: number,
 *   pushFrame: (frame: SidebarNestedFrame) => void,
 *   popFrame: () => void,
 *   clearStack: () => void,
 * }}
 */
export function useTakeoverSidebarStack() {
	const ctx = useContext(TakeoverSidebarStackContext);
	if (!ctx) {
		throw new Error(
			'useTakeoverSidebarStack must be used within TakeoverSidebarStackProvider'
		);
	}
	return ctx;
}
