import React, { useEffect, useRef, useState } from 'react';
import {
  Accordion, AccordionDetails, AccordionSummary, Button, ButtonBase, ClickAwayListener,
  Collapse, Divider, List, ListItem, ListItemIcon, ListItemText,
  MenuItem, MenuList, Paper, Popper, Tooltip, Typography,
} from '@material-ui/core';
import AssignmentInd from '@material-ui/icons/AssignmentInd';
import ChevronRight from '@material-ui/icons/ChevronRight';
import ExpandLess from '@material-ui/icons/ExpandLess';
import ExpandMore from '@material-ui/icons/ExpandMore';
import People from '@material-ui/icons/People';
import Person from '@material-ui/icons/Person';
import Tune from '@material-ui/icons/Tune';
import { alpha, makeStyles } from '@material-ui/core/styles';
import { useHistory, useSidebar } from '@openimis/fe-core';
import { resolveMenuEntries } from './menu-entries';

const useStyles = makeStyles((theme) => ({
  heading: {
    fontSize: theme.menu.appBar.fontSize,
    color: theme.palette.text.second,
    paddingTop: theme.menu.appBar.fontSize / 2,
    textTransform: 'none',
  },
  popper: { zIndex: theme.zIndex.modal + 1 },
  paper: { minWidth: theme.spacing(32.5) },
  flyout: { minWidth: theme.spacing(32.5), marginLeft: theme.spacing(0.25) },
  item: { color: theme.palette.primary.main, minHeight: theme.spacing(5.5) },
  icon: { color: 'inherit', minWidth: theme.spacing(5) },
  child: { paddingLeft: theme.spacing(4) },
  drawer: { width: '100%', display: 'block', padding: 0 },
  drawerHeading: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.secondary.main,
  },
  railItem: {
    width: '100%',
    height: 56,
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.secondary.main,
    borderBottom: `1px solid ${alpha(theme.palette.secondary.main, 0.12)}`,
    '&:hover, &.Mui-focusVisible': { backgroundColor: alpha(theme.palette.primary.main, 0.85) },
  },
  railItemActive: { boxShadow: `inset 4px 0 0 ${theme.palette.secondary.main}` },
  railHeading: {
    padding: theme.spacing(1.5, 2),
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.secondary.main,
    fontWeight: 600,
  },
  railPaper: { marginLeft: theme.spacing(0.5) },
}));

// Same rule as fe-core's menu: the page route, or anything under it
const isCurrentRoute = (entry) => {
  const { pathname } = window.location;
  const route = `${process.env.PUBLIC_URL || ''}${entry.route}`;
  return !!entry.route && (pathname === route || pathname.startsWith(`${route}/`));
};
const containsCurrentRoute = (entry) => isCurrentRoute(entry) || (entry.children || []).some(isCurrentRoute);

const MENU_ICONS = {
  AssignmentInd, People, Person, Tune,
};

export default function SocialProtectionMenu({
  modulesManager, entries, rights, header, menuId, menuVariant,
  icon, isInitiallyOpen = false,
}) {
  const classes = useStyles();
  const history = useHistory();
  const { collapsed } = useSidebar();
  const isRail = menuVariant !== 'AppBar' && collapsed;
  const headingRef = useRef(null);
  const childListRef = useRef(null);
  const closeTimer = useRef(null);
  const [open, setOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(isInitiallyOpen);
  const [parent, setParent] = useState(null);
  const [anchor, setAnchor] = useState(null);
  const visibleEntries = resolveMenuEntries(
    entries,
    modulesManager.getConf('fe-core', 'menus', []),
    menuId,
    rights,
    modulesManager.getMenuEntries(),
  );
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  const keepFlyoutOpen = () => clearTimeout(closeTimer.current);
  const close = () => {
    keepFlyoutOpen();
    setOpen(false);
    setParent(null);
    setAnchor(null);
  };
  const navigate = (event, route) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    close();
    history.push(route);
  };
  const showFlyout = (event, entry) => {
    keepFlyoutOpen();
    setAnchor(event.currentTarget);
    setParent(entry);
  };
  const deferClose = () => {
    keepFlyoutOpen();
    closeTimer.current = setTimeout(() => { setParent(null); setAnchor(null); }, 180);
  };
  const iconFor = (entry) => {
    const ConfigIcon = entry.menuIcon && MENU_ICONS[entry.menuIcon];
    return ConfigIcon ? <ConfigIcon /> : entry.icon;
  };
  const renderLink = (entry, drawer = false) => (
    <MenuItem
      key={entry.id}
      component="a"
      role="menuitem"
      className={classes.item}
      href={`${process.env.PUBLIC_URL || ''}${entry.route}`}
      onClick={(event) => navigate(event, entry.route)}
      onMouseEnter={drawer ? undefined : () => { setParent(null); setAnchor(null); }}
    >
      <ListItemIcon className={classes.icon}>{iconFor(entry)}</ListItemIcon>
      <ListItemText primary={entry.text} />
    </MenuItem>
  );

  if (menuVariant !== 'AppBar' && !isRail) {
    return (
      <Accordion expanded={drawerOpen} onChange={(_, value) => setDrawerOpen(value)}>
        <AccordionSummary expandIcon={<ExpandMore />} className={classes.drawerHeading}>
          {icon}
          <Typography>{header}</Typography>
        </AccordionSummary>
        <AccordionDetails className={classes.drawer}>
          <List>
            {visibleEntries.map((entry) => (entry.children ? (
              <React.Fragment key={entry.id}>
                <ListItem
                  button
                  className={classes.item}
                  aria-expanded={parent?.id === entry.id}
                  onClick={() => setParent(parent?.id === entry.id ? null : entry)}
                >
                  <ListItemIcon className={classes.icon}>{iconFor(entry)}</ListItemIcon>
                  <ListItemText primary={entry.text} />
                  {parent?.id === entry.id ? <ExpandLess /> : <ExpandMore />}
                </ListItem>
                <Collapse in={parent?.id === entry.id} unmountOnExit>
                  <List className={classes.child}>{entry.children.map((child) => renderLink(child, true))}</List>
                </Collapse>
              </React.Fragment>
            ) : renderLink(entry, true)))}
          </List>
        </AccordionDetails>
      </Accordion>
    );
  }

  return (
    <>
      {isRail ? (
        // Collapsed sidebar: icon only, entries open beside the rail
        <Tooltip title={header} placement="right" disableHoverListener={open} disableFocusListener={open}>
          <ButtonBase
            ref={headingRef}
            className={[classes.railItem, visibleEntries.some(containsCurrentRoute) && classes.railItemActive]
              .filter(Boolean)
              .join(' ')}
            aria-label={typeof header === 'string' ? header : undefined}
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => { if (open) close(); else setOpen(true); }}
          >
            {icon || <AssignmentInd />}
          </ButtonBase>
        </Tooltip>
      ) : (
        <Button
          ref={headingRef}
          className={classes.heading}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => { if (open) close(); else setOpen(true); }}
        >
          {header}
          <ExpandMore />
        </Button>
      )}
      <Popper
        open={open}
        anchorEl={headingRef.current}
        placement={isRail ? 'right-start' : 'bottom-start'}
        className={classes.popper}
        modifiers={isRail ? { preventOverflow: { boundariesElement: 'viewport' } } : undefined}
      >
        <ClickAwayListener onClickAway={close}>
          <div
            role="presentation"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                if (parent) {
                  anchor?.focus(); setParent(null); setAnchor(null);
                } else {
                  close(); headingRef.current?.focus();
                }
              }
              if (event.key === 'Tab') close();
            }}
          >
            <Paper className={isRail ? `${classes.paper} ${classes.railPaper}` : classes.paper}>
              {isRail && <Typography variant="subtitle2" className={classes.railHeading}>{header}</Typography>}
              <MenuList aria-label={header} autoFocusItem={open}>
                {visibleEntries.flatMap((entry) => (entry.children ? (
                  <MenuItem
                    key={entry.id}
                    id={`${menuId}-${entry.id}`}
                    className={classes.item}
                    aria-haspopup="menu"
                    aria-expanded={parent?.id === entry.id}
                    aria-controls={parent?.id === entry.id ? `${menuId}-flyout` : undefined}
                    onMouseEnter={(event) => showFlyout(event, entry)}
                    onMouseLeave={deferClose}
                    onClick={(event) => showFlyout(event, entry)}
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowRight') {
                        event.preventDefault(); event.stopPropagation(); showFlyout(event, entry);
                        setTimeout(() => childListRef.current?.querySelector('[role="menuitem"]')?.focus(), 0);
                      }
                    }}
                  >
                    <ListItemIcon className={classes.icon}>{iconFor(entry)}</ListItemIcon>
                    <ListItemText primary={entry.text} />
                    <ChevronRight />
                  </MenuItem>
                ) : [
                  renderLink(entry),
                  entry.withDivider ? <Divider key={`${entry.id}-divider`} /> : null,
                ]))}
              </MenuList>
            </Paper>
            <Popper
              open={Boolean(parent && anchor)}
              anchorEl={anchor}
              placement="right-start"
              disablePortal
              className={classes.popper}
              modifiers={{ flip: { enabled: true }, preventOverflow: { boundariesElement: 'viewport' } }}
            >
              <Paper className={classes.flyout} onMouseEnter={keepFlyoutOpen} onMouseLeave={deferClose}>
                <MenuList
                  ref={childListRef}
                  id={`${menuId}-flyout`}
                  aria-labelledby={parent ? `${menuId}-${parent.id}` : undefined}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowLeft') {
                      event.preventDefault(); event.stopPropagation();
                      anchor?.focus(); setParent(null); setAnchor(null);
                    }
                  }}
                >
                  {parent?.children.map((entry) => (
                    <MenuItem
                      key={entry.id}
                      component="a"
                      role="menuitem"
                      className={classes.item}
                      href={`${process.env.PUBLIC_URL || ''}${entry.route}`}
                      onClick={(event) => navigate(event, entry.route)}
                    >
                      <ListItemIcon className={classes.icon}>{iconFor(entry)}</ListItemIcon>
                      <ListItemText primary={entry.text} />
                    </MenuItem>
                  ))}
                </MenuList>
              </Paper>
            </Popper>
          </div>
        </ClickAwayListener>
      </Popper>
    </>
  );
}
