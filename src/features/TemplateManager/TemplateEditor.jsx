/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable no-unsafe-optional-chaining */
import { useEffect, useState, useRef, useCallback, useMemo, } from 'react';
import { GoArrowLeft } from 'react-icons/go';
import { FiZoomIn, FiZoomOut } from 'react-icons/fi';
import { useNavigate, useParams } from 'react-router-dom';
import axiosApi from "../../Interceptor/axios"
import { Rnd } from 'react-rnd';

// Redux Toolkit
import { useDispatch, useSelector } from 'react-redux';
import { getLayoutData, updateTemplateData, } from '../../redux/reducers/templateSlice';
import { updateSkewPosition, updateSkewDimensions, } from '../../redux/reducers/skewSlice';
import { updateBoxGeometry } from '../../redux/reducers/boxSlice';
import { selectBox } from '../../redux/reducers/boxSlice';
import { isFormPanelOpen } from '../../redux/reducers/tempControlSlice';
import { toast } from 'react-hot-toast';
import { setSelectedSkewCorners } from '../../redux/reducers/skewSlice';
import { renderBoxes } from '../../redux/reducers/boxSlice';

// Components
import Controls from './editorHelper/controls';
import Skews from './editorHelper/skews';
import MappingForm from './editorHelper/BoxForm';
import DynamicGrid from './editorHelper/dynamicGrid';
import MergeModal from './editorHelper/mergeModel';

const tourSteps = [
  {
    title: 'Toolbar',
    target: '#tour-body',
    content:
      'This is your main floating control panel. From here, you can manage all your workspace tools.',
    placement: 'top',
    disableBeacon: true,
  },
  {
    title: 'Skew Calibration Switch',
    target: '#tour-skew-btn',
    content:
      'Toggle this switch to view and adjust the four red skew corners on your document.',
    placement: 'top',
  },
  {
    title: 'Hand Tool',
    target: '#tour-pan-btn',
    content:
      'Click the Hand tool to drag and pan around your canvas without moving any boxes.',
    placement: 'top',
  },
  {
    title: 'Add Mapping box',
    target: '#tour-add-btn',
    content:
      'Click the Plus icon to open the Form Panel and create a new OMR area.',
    placement: 'top',
  },
  {
    title: 'Duplicate / Copy Box',
    target: '#tour-duplicate-btn',
    content:
      'Select an existing box on the canvas, then click here to instantly duplicate it.',
    placement: 'top',
  },
  {
    title: 'Delete Mapping box',
    target: '#tour-delete-btn',
    content: 'Select a box and click the trash can to delete it.',
    placement: 'top',
  },
  {
    title: 'Merge / Group Boxes',
    target: '#tour-merge-btn',
    content:
      'Need to combine fields? Click here to open the Merge Panel and group boxes together.',
    placement: 'top',
  },
  {
    title: 'Save Template',
    target: '#tour-save-btn',
    content: 'Click here to save your template.',
    placement: 'top',
  },
  {
    title: 'Zoom In / Out',
    target: '#tour-zoom-btn',
    content: 'Use these buttons to zoom in and out of the canvas.',
    placement: 'top',
  },
  {
    title: 'Back to templates List',
    target: '#tour-back-btn',
    content: 'Click here to go back to the templates list.',
    placement: 'top',
  },
];

const GEO_KEYS = ['x', 'y', 'width', 'height'];

// image px -> screen px (no rounding, so nothing drifts on load/save)
const scaleGeo = (obj, s) => {
  const out = { ...obj };
  GEO_KEYS.forEach((k) => {
    if (typeof obj[k] === 'number') out[k] = obj[k] * s;
  });
  return out;
};

const normalizeCorners = (json) => {
  if (
    Array.isArray(json?.referncefield) &&
    json.referncefield.length > 0
  ) {
    const obj = json.referncefield[0];

    if (obj && typeof obj === "object") {
      return Object.fromEntries(
        Object.entries(obj).map(([key, value]) => [
          key,
          {
            ...value,
            selected: true,
          },
        ])
      );
    }
  }

  if (
    json?.referncefield &&
    !Array.isArray(json.referncefield) &&
    Object.keys(json.referncefield).length > 0
  ) {
    return Object.fromEntries(
      Object.entries(json.referncefield).map(([key, value]) => [
        key,
        {
          ...value,
          selected: true,
        },
      ])
    );
  }

  if (Array.isArray(json?.referenceCoordinate)) {
    return json.referenceCoordinate.reduce((acc, c) => {
      if (!c?.position) return acc;

      acc[c.position] = {
        x: c.x,
        y: c.y,
        width: c.width,
        height: c.height,
        selected: true,
      };

      return acc;
    }, {});
  }

  return null;
};

// Works in whatever space the box is passed in (we pass image-space boxes)
const getBubbleCoordinates = (box) => {
  if (!box) return [];

  const {
    x = 0,
    y = 0,
    width = 0,
    height = 0,
    totalRow = 0,
    totalCol = 0,
  } = box;
  const rows = Number(totalRow);
  const cols = Number(totalCol);

  if (!rows || !cols || rows <= 0 || cols <= 0 || !width || !height) return [];

  const cellWidth = width / cols;
  const cellHeight = height / rows;

  const rawRadius = box?.radius ?? 0.35;
  const rScale = rawRadius > 1 ? rawRadius / 10 : rawRadius;
  const radius = Math.min(cellWidth, cellHeight) * rScale;

  const bubbles = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = x + col * cellWidth + cellWidth / 2;
      const cy = y + row * cellHeight + cellHeight / 2;
      bubbles.push({
        x: Math.round(cx - radius + 1.7),
        y: Math.round(cy - radius + 1.7),
        width: Math.round(radius * 2),
        height: Math.round(radius * 2),
        row,
        col,
      });
    }
  }
  return bubbles;
};

const getMergeBoxCoordinates = (selectedBoxes) => {
  if (!selectedBoxes || selectedBoxes.length === 0) return null;

  const first = selectedBoxes[0];
  let minX = first.x;
  let minY = first.y;
  let maxX = first.x + first.width;
  let maxY = first.y + first.height;

  for (let i = 1; i < selectedBoxes.length; i++) {
    const b = selectedBoxes[i];
    minX = Math.min(minX, b.x);
    minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.width);
    maxY = Math.max(maxY, b.y + b.height);
  }

  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
};

const TemplateEditor = () => {
  const [zoomLevel, setZoomLevel] = useState(100);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [jsonData, setJsonData] = useState([]);
  const [boxGeometry, setBoxGeometry] = useState({});
  const [runTour, setRunTour] = useState(false);

  // displayed width / natural width of the template image (null until loaded)
  const [scale, setScale] = useState(null);

  // PAN / DRAG
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  const { Id } = useParams();
  const [activeSkewCorner, setActiveSkewCorner] = useState(null);

  const containerRef = useRef(null);
  const imageRef = useRef(null); // wrapper div = coordinate space used by Rnd

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 10, 300));
  const handleZoomOut = () => {
    setZoomLevel((prev) => {
      const nextZoom = Math.max(prev - 10, 50);
      if (nextZoom === 50) setPosition({ x: 0, y: 0 });
      return nextZoom;
    });
  };

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { layoutData } = useSelector((state) => state.templates);
  const tempData = layoutData;
  const skewData = useSelector((state) => state.skew.skewData);
  const isPanelOpen = useSelector((state) => state.skew.isPanelOpen);

  const isPanMode = useSelector((state) => state.tempControl.isPanModeActive);
  const isFormOpen = useSelector((state) => state.tempControl.isFormPanelOpen);
  const isMergePanel = useSelector((state) => state.tempControl.isMergePanelOpen);

  const boxes = useSelector((state) => state.BoxData.boxes);
  const mergeFields = useSelector((state) => state.BoxData.mergefields);
  const selectedBoxId = useSelector((state) => state.BoxData.selectedBoxId);

  // offsetWidth ignores CSS transform, so zoom does not affect it.
  const handleImageLoad = (e) => {
    const img = e.currentTarget;
    const displayedWidth = imageRef.current?.offsetWidth || img.offsetWidth;
    if (img.naturalWidth && displayedWidth) {
      setScale(displayedWidth / img.naturalWidth);
    }
  };

  // FETCH TEMPLATE JSON
  const getJsonData = useCallback(async () => {
    if (!Id) return;

    try {
      const { payload } = await dispatch(getLayoutData(Id));
      const jsonXPath = payload?.data?.jsonPath;
      if (!jsonXPath) throw new Error('JSON path not found');

      const encodedPath = jsonXPath.split('/').map(encodeURIComponent).join('/');

      const { data } = await axiosApi.get(
        `${import.meta.env.VITE_BACKEND_URL}${encodedPath}`,
      );
      setJsonData(data);
    } catch (error) {
      console.error('Error fetching template data:', error);
    }
  }, [Id, dispatch]);

  useEffect(() => {
    getJsonData();
  }, [getJsonData]);

  useEffect(() => {
    if (!scale || !jsonData) return;

    const corners = normalizeCorners(jsonData);
    if (!Array.isArray(jsonData.fields) && !corners) return;

    const fields = (jsonData.fields || []).map((f) =>
      scaleGeo(f, scale)
    );

    dispatch(
      renderBoxes({
        ...jsonData,
        mergedfields:
          jsonData.mergedfields ??
          jsonData.mergedFields ??
          [],
        fields,
      })
    );

    if (corners && Object.keys(corners).length > 0) {
      const scaledCorners = Object.fromEntries(
        Object.entries(corners).map(([key, point]) => [
          key,
          scaleGeo(point, scale),
        ])
      );

      dispatch(setSelectedSkewCorners(scaledCorners));
    }

    setBoxGeometry({});
  }, [scale, jsonData, dispatch]);

  const getBoxGeometry = (box) =>
    boxGeometry[box.id] || {
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
    };

  // MERGE BOUNDARIES (screen space, derived from live boxes)
  const mergeBoundaries = useMemo(() => {
    if (!mergeFields || mergeFields.length === 0 || !boxes) return [];

    return mergeFields
      .map((mergeGroup) => {
        const liveGroup = boxes.filter((b) =>
          mergeGroup.childrenIds.includes(b.id),
        );
        if (liveGroup.length === 0) return null;

        const coords = getMergeBoxCoordinates(liveGroup);
        if (!coords) return null;

        return {
          id: mergeGroup.mergeId,
          name: mergeGroup.fieldName,
          ...coords,
        };
      })
      .filter(Boolean);
  }, [boxes, mergeFields]);

  // Selected skew corners (screen space)
  const activeSkewCoordinates = useMemo(
    () =>
      Object.entries(skewData || {}).reduce((acc, [key, point]) => {
        if (point.selected) {
          acc[key] = {
            x: point.x,
            y: point.y,
            width: point.width,
            height: point.height,
            selected: point.selected,
          };
        }
        return acc;
      }, {}),
    [skewData],
  );

  // SAVE: screen px -> image px
  const handleSaveTemplate = useCallback(async () => {
    if (!tempData?.data?.fileName) return;
    const wrap = imageRef.current;
    const imgEl = wrap?.querySelector('img');
    const liveScale =
      wrap && imgEl?.naturalWidth
        ? wrap.offsetWidth / imgEl.naturalWidth
        : null;

    if (!liveScale || !isFinite(liveScale)) {
      toast.error('Image is still loading, please try again');
      return;
    }

    const { fileName } = tempData?.data;
    const toImg = (v) => Math.round(v / liveScale);

    const fields = boxes.map((box) => {
      const imgBox = {
        ...box,
        x: toImg(box.x),
        y: toImg(box.y),
        width: toImg(box.width),
        height: toImg(box.height),
      };
      return { ...imgBox, bubbles: getBubbleCoordinates(imgBox) };
    });

    const selectedReferences = Object.entries(
      activeSkewCoordinates || {}
    );

    const referncefield =
      selectedReferences.length > 0
        ? [
          Object.fromEntries(
            selectedReferences.map(([position, point]) => [
              position,
              {
                x: toImg(point.x),
                y: toImg(point.y),
                width: toImg(point.width),
                height: toImg(point.height),
              },
            ])
          ),
        ]
        : [];

    const referenceCoordinate = selectedReferences.length > 0
      ? selectedReferences.map(([position, point]) => ({
        position,
        width: toImg(point.width),
        height: toImg(point.height),
        x: toImg(point.x),
        y: toImg(point.y),
      }))
      : [];

    const templateData = {
      name: fileName,
      fields,
      mergedfields: mergeFields,
      referncefield,
      referenceCoordinate,
    };

    const jsonFileName = fileName.endsWith('.json')
      ? fileName
      : `${fileName}.json`;

    const jsonFile = new File([JSON.stringify(templateData)], jsonFileName, {
      type: 'application/json',
    });

    try {
      await dispatch(
        updateTemplateData({ FileName: fileName, tempName: jsonFile }),
      );
      navigate('/app/template');
    } catch {
      toast.error('Failed to save template');
    }
  }, [tempData?.data, boxes, mergeFields, activeSkewCoordinates, dispatch, navigate]);

  // KEYBOARD: ARROW KEY PANNING & BOX MOVEMENT
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
        return;
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      )
        return;

      e.preventDefault();
      const MOVE_STEP = 1;

      // 1. Skew corner
      if (activeSkewCorner && skewData[activeSkewCorner] && !isPanMode) {
        const currentPoint = skewData[activeSkewCorner];
        let newX = currentPoint.x;
        let newY = currentPoint.y;

        if (e.key === 'ArrowLeft') newX -= MOVE_STEP;
        if (e.key === 'ArrowRight') newX += MOVE_STEP;
        if (e.key === 'ArrowUp') newY -= MOVE_STEP;
        if (e.key === 'ArrowDown') newY += MOVE_STEP;

        dispatch(
          updateSkewPosition({ corner: activeSkewCorner, x: newX, y: newY }),
        );
        return;
      }

      // 2. Selected box
      if (selectedBoxId && !isPanMode) {
        const selectedBox = boxes.find((b) => b.id === selectedBoxId);
        if (!selectedBox) return;

        const currentGeo = boxGeometry[selectedBoxId] || {
          x: selectedBox.x,
          y: selectedBox.y,
          width: selectedBox.width,
          height: selectedBox.height,
        };

        let newX = currentGeo.x;
        let newY = currentGeo.y;

        if (e.key === 'ArrowLeft') newX -= MOVE_STEP;
        if (e.key === 'ArrowRight') newX += MOVE_STEP;
        if (e.key === 'ArrowUp') newY -= MOVE_STEP;
        if (e.key === 'ArrowDown') newY += MOVE_STEP;

        setBoxGeometry((prev) => ({
          ...prev,
          [selectedBoxId]: { ...currentGeo, x: newX, y: newY },
        }));

        dispatch(
          updateBoxGeometry({
            id: selectedBoxId,
            x: newX,
            y: newY,
            width: currentGeo.width,
            height: currentGeo.height,
          }),
        );
        return;
      }

      // 3. Canvas panning
      const PAN_STEP = 20;
      setPosition((prevPos) => {
        let newX = prevPos.x;
        let newY = prevPos.y;

        if (e.key === 'ArrowLeft') newX += PAN_STEP;
        if (e.key === 'ArrowRight') newX -= PAN_STEP;
        if (e.key === 'ArrowUp') newY += PAN_STEP;
        if (e.key === 'ArrowDown') newY -= PAN_STEP;

        if (!containerRef.current || !imageRef.current)
          return { x: newX, y: newY };

        const containerRect = containerRef.current.getBoundingClientRect();
        const zoom = zoomLevel / 100;
        const scaledWidth = imageRef.current.offsetWidth * zoom;
        const scaledHeight = imageRef.current.offsetHeight * zoom;

        const maxX = Math.max(0, (scaledWidth - containerRect.width) / 2);
        const maxY = Math.max(0, (scaledHeight - containerRect.height) / 2);

        return {
          x: Math.min(Math.max(newX, -maxX), maxX),
          y: Math.min(Math.max(newY, -maxY), maxY),
        };
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomLevel, selectedBoxId, boxes, boxGeometry, dispatch, isPanMode, activeSkewCorner, skewData,]);

  // MOUSE PAN
  const handleMouseDown = (e) => {
    if (!isPanMode) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
  };

  // ALT + MOUSE WHEEL ZOOM
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e) => {
      if (!e.altKey) return;

      e.preventDefault();

      const ZOOM_STEP = 10;
      const currentZoom = zoomLevel;

      const nextZoom =
        e.deltaY < 0
          ? Math.min(currentZoom + ZOOM_STEP, 300)
          : e.deltaY > 0
            ? Math.max(currentZoom - ZOOM_STEP, 50)
            : currentZoom;

      if (nextZoom === currentZoom) return;

      const zoomRatio = nextZoom / currentZoom;
      let nextPosition;

      if (e.deltaY < 0) {
        const image = imageRef.current;
        if (!image) return;

        const rect = image.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const mouseOffsetX = e.clientX - centerX;
        const mouseOffsetY = e.clientY - centerY;

        nextPosition = {
          x: position.x + mouseOffsetX * (1 - zoomRatio),
          y: position.y + mouseOffsetY * (1 - zoomRatio),
        };
      } else {
        nextPosition = {
          x: position.x * zoomRatio,
          y: position.y * zoomRatio,
        };
      }

      if (nextZoom === 50) {
        nextPosition = { x: 0, y: 0 };
      }

      setPosition(nextPosition);
      setZoomLevel(nextZoom);
    };

    container.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    return () => {
      container.removeEventListener("wheel", handleWheel);
    };
  }, [zoomLevel, position]);

  const handleMouseMove = (e) => {
    if (!isDragging || !isPanMode) return;
    if (!containerRef.current || !imageRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const targetX = e.clientX - dragStartRef.current.x;
    const targetY = e.clientY - dragStartRef.current.y;

    const zoom = zoomLevel / 100;
    const scaledWidth = imageRef.current.offsetWidth * zoom;
    const scaledHeight = imageRef.current.offsetHeight * zoom;

    const maxX = Math.max(0, (scaledWidth - containerRect.width) / 2);
    const maxY = Math.max(0, (scaledHeight - containerRect.height) / 2);

    setPosition({
      x: Math.min(Math.max(targetX, -maxX), maxX),
      y: Math.min(Math.max(targetY, -maxY), maxY),
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleBoxClick = (box) => {
    dispatch(isFormPanelOpen(box));
    dispatch(selectBox(box.id));
    setActiveSkewCorner(null);
  };

  const startTour = () => {
    setRunTour(false);
    setTimeout(() => setRunTour(true), 100);
  };

  const handleTourCallback = (data) => {
    const { status } = data;
    if (status === 'finished' || status === 'skipped') setRunTour(false);
  };

  const px = (v) => parseFloat(v);

  const zoomFactor = zoomLevel / 100;
  const screenHandleSize = 10;

  return (
    <div className="h-full w-full bg-white">
      {/* ACTION TOOLBAR */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center justify-center">
          <button
            id='tour-back-btn'
            onClick={() => navigate(-1)}
            className="mr-1 pb-1 rounded border-0 bg-white shadow-none hover:bg-slate-200 cursor-pointer"
          >
            <GoArrowLeft size={22} />
          </button>

          <div className="flex items-center font-semibold font-[outfit]">
            <h5 className="mr-2 mb-0 hidden text-slate-900 whitespace-nowrap lg:block">
              Template Name
            </h5>

            <span className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm font-medium text-slate-700 min-w-52 overflow-x-hidden text-ellipsis whitespace-nowrap">
              {tempData?.data?.fileName}
            </span>
          </div>
        </div>

        <div className="flex items-center">
          <button
            type='button'
            onClick={startTour}
            title='Start Editor Tour'
            className="mr-3 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white border border-blue-600 font-[outfit] hover:bg-blue-700 cursor-pointer"
          >
            Tutorial Tour
          </button>

          <div
            id='tour-zoom-btn'
            className="mr-3 flex items-center rounded-lg border border-slate-200 bg-white px-2 shadow-sm"
          >
            <button
              type='button'
              className="mr-0 border-0 bg-transparent p-2 text-slate-500 shadow-none cursor-pointer hover:text-slate-700"
              onClick={handleZoomIn}
            >
              <FiZoomIn size={22} />
            </button>

            <span className="px-2 font-bold text-blue-600">
              {zoomLevel}%
            </span>

            <button
              type='button'
              className="border-0 bg-transparent p-2 text-slate-500 shadow-none cursor-pointer hover:text-slate-700"
              onClick={handleZoomOut}
            >
              <FiZoomOut size={22} />
            </button>
          </div>

          <button
            id='tour-save-btn'
            onClick={handleSaveTemplate}
            type='button'
            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white border border-blue-600 font-[outfit] hover:bg-blue-700 cursor-pointer"
          >
            Save <span>Template</span>
          </button>
        </div>
      </div>

      {/* CANVAS WORKSPACE AREA */}
      <div
        ref={containerRef}
        className="relative flex h-[90%] items-center justify-center overflow-auto rounded-lg shadow-sm"
        style={{
          backgroundColor: '#EAF2FC',
          backgroundImage: 'radial-gradient(#cbd5e1 2.5px, transparent 1.5px)',
          backgroundSize: '35px 35px',
          cursor: isPanMode ? (isDragging ? 'grabbing' : 'grab') : 'default',
          scrollbarWidth: "thin"
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          className="relative inline-block rounded bg-white p-2 shadow-lg select-none"
          style={{
            maxWidth: '450px',
            transform: `translate(${position.x}px, ${position.y}px) scale(${zoomFactor})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 0.1s ease-out',
          }}>
          <div
            ref={imageRef}
            className="relative h-full w-full">
            <img
              src={import.meta.env.VITE_BACKEND_URL + tempData?.data?.imgPath}
              alt='OMR Document'
              className="block w-full"
              onLoad={handleImageLoad}
              style={{ pointerEvents: 'none' }}
            />

            {/* Active Skew Boxes */}
            {skewData &&
              Object.entries(skewData).map(([corner, point]) => {
                if (!point?.selected) return null;

                const handleSize = screenHandleSize / zoomFactor;

                const isTinyBox =
                  point.width * zoomFactor < screenHandleSize ||
                  point.height * zoomFactor < screenHandleSize;

                const handleOffset = isTinyBox ? -handleSize : -handleSize / 2;

                const baseHandleStyle = {
                  position: 'absolute',
                  width: `${handleSize}px`,
                  height: `${handleSize}px`,
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderRadius: '50%',
                  boxSizing: 'border-box',
                  zIndex: 1001,
                  pointerEvents: 'auto',
                };

                const resizeHandleStyles = {
                  topLeft: {
                    ...baseHandleStyle,
                    left: `${handleOffset}px`,
                    top: `${handleOffset}px`,
                    cursor: 'nwse-resize',
                  },
                  topRight: {
                    ...baseHandleStyle,
                    right: `${handleOffset}px`,
                    top: `${handleOffset}px`,
                    cursor: 'nesw-resize',
                  },
                  bottomLeft: {
                    ...baseHandleStyle,
                    left: `${handleOffset}px`,
                    bottom: `${handleOffset}px`,
                    cursor: 'nesw-resize',
                  },
                  bottomRight: {
                    ...baseHandleStyle,
                    right: `${handleOffset}px`,
                    bottom: `${handleOffset}px`,
                    cursor: 'nwse-resize',
                  },
                };

                return (
                  <Rnd
                    key={corner}
                    minWidth={5}
                    minHeight={5}
                    position={{ x: point.x, y: point.y }}
                    size={{ width: point.width, height: point.height }}
                    scale={zoomFactor}
                    bounds="parent"
                    disableDragging={isPanMode}
                    enableResizing={isPanMode ? false : { top: false, right: false, bottom: false, left: false, topRight: true, bottomRight: true, bottomLeft: true, topLeft: true }}
                    resizeHandleStyles={resizeHandleStyles}
                    onMouseDown={() => {
                      if (!isPanMode) {
                        setActiveSkewCorner(corner);
                        dispatch(selectBox(null));
                      }
                    }}
                    style={{
                      backgroundColor: activeSkewCorner === corner
                        ? 'rgba(37, 99, 235, 0.45)'
                        : 'rgba(255, 193, 7, 0.45)',
                      border: `1px solid ${activeSkewCorner === corner
                        ? '#2563eb'
                        : '#dc3545'}`,
                      boxSizing: 'border-box',
                      zIndex: 900,
                      pointerEvents: isPanMode ? 'none' : 'auto',
                    }}
                    onDragStop={(e, d) => {
                      dispatch(updateSkewPosition({ corner, x: d.x, y: d.y }));
                    }}
                    onResizeStop={(e, direction, ref, delta, pos) => {
                      dispatch(
                        updateSkewDimensions({
                          corner,
                          width: parseFloat(ref.style.width),
                          height: parseFloat(ref.style.height),
                          x: pos.x,
                          y: pos.y,
                          selected: point.selected,
                        })
                      );
                    }}
                  />
                );
              })}

            {/* Dynamic Grid Boxes */}
            {boxes.map((box) => {
              const geometry = getBoxGeometry(box);

              const patchGeo = (patch) =>
                setBoxGeometry((prev) => ({
                  ...prev,
                  [box.id]: {
                    ...(prev[box.id] || {
                      x: box.x,
                      y: box.y,
                      width: box.width,
                      height: box.height,
                    }),
                    ...patch,
                  },
                }));

              return (
                <Rnd
                  key={box.id}
                  position={{ x: geometry.x, y: geometry.y }}
                  size={{ width: geometry.width, height: geometry.height }}
                  scale={zoomLevel / 100}
                  bounds='parent'
                  disableDragging={isPanMode}
                  onMouseDown={() => {
                    if (!isPanMode) handleBoxClick(box);
                  }}
                  style={{
                    pointerEvents: isPanMode ? 'none' : 'auto',
                    zIndex: 800,
                  }}
                  onDrag={(e, d) => patchGeo({ x: d.x, y: d.y })}
                  onDragStop={(e, d) => {
                    patchGeo({ x: d.x, y: d.y });
                    dispatch(updateBoxGeometry({ id: box.id, x: d.x, y: d.y }));
                  }}
                  onResize={(e, direction, ref, delta, pos) => {
                    patchGeo({
                      x: pos.x,
                      y: pos.y,
                      width: px(ref.style.width),
                      height: px(ref.style.height),
                    });
                  }}
                  onResizeStop={(e, direction, ref, delta, pos) => {
                    const width = px(ref.style.width);
                    const height = px(ref.style.height);
                    patchGeo({ x: pos.x, y: pos.y, width, height });
                    dispatch(
                      updateBoxGeometry({
                        id: box.id,
                        x: pos.x,
                        y: pos.y,
                        width,
                        height,
                      }),
                    );
                  }}
                  enableResizing={
                    isPanMode
                      ? false
                      : {
                        top: true,
                        right: true,
                        bottom: true,
                        left: true,
                        topRight: true,
                        bottomRight: true,
                        bottomLeft: true,
                        topLeft: true,
                      }
                  }
                >
                  <DynamicGrid
                    rows={box.totalRow}
                    cols={box.totalCol}
                    radius={box.radius}
                    width={geometry.width}
                    height={geometry.height}
                    name={box.fieldName}
                    selectedBoxId={selectedBoxId}
                    box={box}
                  />
                </Rnd>
              );
            })}

            {/* MERGE / GROUPING OUTLINE */}
            {mergeBoundaries.map((boundary) => (
              <div
                key={boundary.id}
                style={{
                  position: 'absolute',
                  left: boundary.x,
                  top: boundary.y,
                  width: boundary.width,
                  height: boundary.height,
                  border: '1px dashed red',
                  pointerEvents: 'none',
                  zIndex: 900,
                  boxSizing: 'border-box',
                }}
              >
                {boundary.name && (
                  <div
                    className="absolute -top-2.25 -right-px flex items-center justify-center rounded-xs bg-[#2460FB] px-1 text-[0.35rem] font-medium text-white whitespace-nowrap font-[outfit]"
                  >
                    {boundary.name}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Floating Controls */}
        <div
          className="fixed bottom-23.5 left-1/2 z-100 flex -translate-x-1/2 items-center rounded-full border border-slate-200 bg-white px-6 py-2 shadow-lg"
          style={{ gap: '16px' }}
        >
          <Controls
            tourSteps={tourSteps}
            runTour={runTour}
            handleTourCallback={handleTourCallback}
          />
        </div>

        {/* Skews Dropdown Panel */}
        <div
          className="absolute left-[5%] top-12.5"
          style={{ zIndex: '1000', pointerEvents: isPanelOpen ? 'auto' : 'none' }}
        >
          {isPanelOpen && <Skews />}
        </div>

        {/* FORM */}
        <div
          className="fixed bottom-14 right-8 w-88"
          style={{ height: '78.5%', zIndex: '1000', pointerEvents: isFormOpen ? 'auto' : 'none' }}      >
          {isFormOpen && <MappingForm />}
        </div>

        {/* Merge Panel */}
        <div
          className="absolute top-12.5"
          style={{ zIndex: '9999', pointerEvents: isMergePanel ? 'auto' : 'none' }}
        >
          {isMergePanel && <MergeModal />}
        </div>
      </div>
    </div>
  );
};

export default TemplateEditor;