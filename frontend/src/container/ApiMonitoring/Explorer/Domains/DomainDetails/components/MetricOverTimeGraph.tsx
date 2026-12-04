import { ReactNode } from 'react';
import { Card } from 'antd';
import GridCard from 'container/WidgetCard/Card';
import { Widgets } from 'types/api/widgets/widget';

function MetricOverTimeGraph({
	widget,
	timeRange,
	onDragSelect,
	expandedViewFooter,
}: {
	widget: Widgets;
	timeRange: { startTime: number; endTime: number };
	onDragSelect: (start: number, end: number) => void;
	expandedViewFooter?: ReactNode;
}): JSX.Element {
	return (
		<div>
			<Card bordered className="endpoint-details-card">
				<div className="graph-container">
					<GridCard
						widget={widget}
						isQueryEnabled
						onDragSelect={onDragSelect}
						customOnDragSelect={(): void => {}}
						customTimeRange={timeRange}
						customTimeRangeWindowForCoRelation="5m"
						expandedViewFooter={expandedViewFooter}
					/>
				</div>
			</Card>
		</div>
	);
}

export default MetricOverTimeGraph;
